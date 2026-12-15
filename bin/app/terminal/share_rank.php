<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 共享接入排行（share_access）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';
require_once dirname(dirname(__DIR__)) . '/lib/reverse.php';

if (!function_exists('badash_share_rank')) {

function badash_share_rank($params)
{
    list($start, $end) = badash_date_range($params);
    $limit = badash_int($params, 'limit', 10, 1, 500);
    $period = badash_allowed(badash_param($params, 'period', '1day'), array('1day', '1week', '1month'), '1day');
    $where = badash_where($params, array(
        'user' => '`user`',
        'site' => 'site',
        'terminal' => array('column' => 'terminal', 'type' => 'int'),
    ));

    $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
        . '`user` `key`, srcip, terminal, site, max(' . badash_int64set('shared_tm_count') . ') shared_cnt '
        . 'from ' . badash_table('share_access', $period, $start, $end)
        . $where
        . ' group by `key`, srcip, terminal, site order by shared_cnt limit 20000';
    $sql = 'select `key`, srcip, terminal, site, i(shared_cnt) shared_cnt from (' . $inner . ')';

    $ret = badash_sql(badash_query_id('share_rank', array($start, $end, $period, $limit)), $sql, false, array());
    if ($ret === null) {
        return null;
    }

    $users = array();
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
        if (!isset($users[$userKey])) {
            $users[$userKey] = array(
                'key' => $userKey,
                'shared_cnt' => 0,
                'terminals' => array(),
            );
        }
        $shared = isset($row['shared_cnt']) ? badash_i64($row['shared_cnt']) : 0;
        $terminalKey = $ip . "\x1f" . $terminal . "\x1f" . $site;
        if (!isset($users[$userKey]['terminals'][$terminalKey])) {
            $users[$userKey]['terminals'][$terminalKey] = array(
                'ip' => $ip !== '' ? $ip : '未获取',
                'terminal' => $terminalCode,
                'terminal_label' => $terminalLabel,
                'site' => $site,
                'shared_cnt' => $shared,
            );
        } elseif ($shared > $users[$userKey]['terminals'][$terminalKey]['shared_cnt']) {
            $users[$userKey]['terminals'][$terminalKey]['shared_cnt'] = $shared;
        }
        if ($shared > $users[$userKey]['shared_cnt']) {
            $users[$userKey]['shared_cnt'] = $shared;
        }
    }

    $userKeys = array_keys($users);
    $names = badash_reverse_user($userKeys);
    $rows = array();
    foreach ($users as $userKey => $user) {
        $terminals = array_values($user['terminals']);
        usort($terminals, function ($a, $b) {
            if ($a['shared_cnt'] == $b['shared_cnt']) {
                return strcmp($a['site'], $b['site']);
            }
            return $a['shared_cnt'] < $b['shared_cnt'] ? 1 : -1;
        });
        $sites = array();
        foreach ($terminals as $terminal) {
            $sites[$terminal['site']] = true;
        }
        $rows[] = array(
            'key' => $userKey,
            'user_name' => badash_display_name($names, $userKey),
            'shared_cnt' => $user['shared_cnt'],
            'terminal_cnt' => count($terminals),
            'site_cnt' => count($sites),
            'terminals' => $terminals,
        );
    }
    usort($rows, function ($a, $b) {
        if ($a['shared_cnt'] == $b['shared_cnt']) {
            if ($a['terminal_cnt'] == $b['terminal_cnt']) {
                return 0;
            }
            return $a['terminal_cnt'] < $b['terminal_cnt'] ? 1 : -1;
        }
        return $a['shared_cnt'] < $b['shared_cnt'] ? 1 : -1;
    });
    $rows = array_slice($rows, 0, $limit);

    return array('start' => $start, 'end' => $end, 'period' => $period, 'rows' => $rows);
}

badash_register('badash_share_rank', __FILE__);
}
