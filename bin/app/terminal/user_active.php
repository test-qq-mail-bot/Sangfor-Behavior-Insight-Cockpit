<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 用户活跃天数排行（user_active，1day 表）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';
require_once dirname(dirname(__DIR__)) . '/lib/reverse.php';

if (!function_exists('badash_user_active')) {

function badash_user_active($params)
{
    list($start, $end) = badash_date_range($params);
    $limit = badash_int($params, 'limit', 10, 1, 500);
    $where = badash_where($params, array(
        'user' => '`user`',
        'site' => 'site',
        'terminal' => array('column' => 'terminal', 'type' => 'int'),
    ));

    /*
     * user_active 是 1day 表。原查询跨多天时对 days 取 max，结果几乎总是 1，
     * 并不能代表活跃天数。按天查询并合并，既得到真实活跃天数，也能保留
     * 每个用户全部终端明细。
     */
    $dayRows = array();
    foreach (badash_each_day($start, $end, 31) as $day) {
        $inner = 'select /* COLLECT:collector.date@core */ '
            . '`user` `key`, srcip, terminal, site '
            . 'from ' . badash_table('user_active', '1day', $day, $day)
            . $where
            . ' group by `key`, srcip, terminal, site';
        $sql = 'select `key`, srcip, terminal, site from (' . $inner . ')';
        $ret = badash_sql(
            badash_query_id('user_active_day', array($day, md5($where))),
            $sql,
            false,
            array()
        );
        if ($ret === null) {
            return null;
        }
        foreach (badash_rows($ret) as $row) {
            $userKey = isset($row['key']) ? (string)$row['key'] : '';
            if ($userKey === '') {
                continue;
            }
            $ip = isset($row['srcip']) ? badash_ipv4($row['srcip']) : '';
            $site = isset($row['site']) && (string)$row['site'] !== '' ? (string)$row['site'] : '未定义位置';
            $terminal = isset($row['terminal']) ? (string)$row['terminal'] : '';
            $terminalCode = (string)badash_i64($terminal);
            $terminalLabel = badash_terminal_label($terminal);
            $terminalKey = $ip . "\x1f" . $terminal . "\x1f" . $site;
            if (!isset($dayRows[$userKey])) {
                $dayRows[$userKey] = array('days' => array(), 'terminals' => array());
            }
            $dayRows[$userKey]['days'][$day] = true;
            if (!isset($dayRows[$userKey]['terminals'][$terminalKey])) {
                $dayRows[$userKey]['terminals'][$terminalKey] = array(
                    'ip' => $ip !== '' ? $ip : '未获取',
                    'terminal' => $terminalCode,
                    'terminal_label' => $terminalLabel,
                    'site' => $site,
                    'days' => array(),
                );
            }
            $dayRows[$userKey]['terminals'][$terminalKey]['days'][$day] = true;
        }
    }

    $names = badash_reverse_user(array_keys($dayRows));
    $rows = array();
    foreach ($dayRows as $userKey => $user) {
        $terminals = array();
        $sites = array();
        foreach ($user['terminals'] as $terminal) {
            $sites[$terminal['site']] = true;
            $terminals[] = array(
                'ip' => $terminal['ip'],
                'terminal' => $terminal['terminal'],
                'terminal_label' => $terminal['terminal_label'],
                'site' => $terminal['site'],
                'days' => count($terminal['days']),
            );
        }
        usort($terminals, function ($a, $b) {
            if ($a['days'] == $b['days']) {
                return strcmp($a['site'], $b['site']);
            }
            return $a['days'] < $b['days'] ? 1 : -1;
        });
        $rows[] = array(
            'key' => $userKey,
            'user_name' => badash_display_name($names, $userKey),
            'days' => count($user['days']),
            'terminal_cnt' => count($terminals),
            'site_cnt' => count($sites),
            'terminals' => $terminals,
        );
    }
    usort($rows, function ($a, $b) {
        if ($a['days'] == $b['days']) {
            if ($a['terminal_cnt'] == $b['terminal_cnt']) {
                return 0;
            }
            return $a['terminal_cnt'] < $b['terminal_cnt'] ? 1 : -1;
        }
        return $a['days'] < $b['days'] ? 1 : -1;
    });
    $rows = array_slice($rows, 0, $limit);

    return array('start' => $start, 'end' => $end, 'rows' => $rows);
}

badash_register('badash_user_active', __FILE__);
}
