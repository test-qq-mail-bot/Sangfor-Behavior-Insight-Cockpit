<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 流量 TOP 排行（按用户/组，基于 flux_duration_action）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';
require_once dirname(dirname(__DIR__)) . '/lib/reverse.php';

if (!function_exists('badash_top_flux')) {

function badash_top_flux($params)
{
    list($start, $end) = badash_date_range($params);
    $limit = badash_int($params, 'limit', 10, 1, 500);
    $period = badash_allowed(badash_param($params, 'period', '1day'), array('1day', '1week', '1month'), '1day');
    $dim = badash_allowed(badash_param($params, 'dim', 'user'), array('user', 'group'), 'user');

    if ($dim === 'group') {
        $field = '`group`';
        $table = badash_table('group_flux_midtable', $period, $start, $end);
        $where = badash_where($params, array(
            'group' => '`group`',
            'site' => 'site',
            'line' => '`line`',
            'app' => 'serv_app',
            'terminal' => array('column' => 'terminal', 'type' => 'int'),
            'action' => array('column' => 'action', 'type' => 'int'),
            'is_webapp' => array('column' => 'is_webapp', 'type' => 'int'),
        ));
    } else {
        $field = '`user`';
        $table = badash_table('flux_duration_action', $period, $start, $end);
        $where = badash_where($params, array(
            'user' => '`user`',
            'site' => 'site',
            'line' => '`line`',
            'app' => 'serv_app',
            'terminal' => array('column' => 'terminal', 'type' => 'int'),
            'action' => array('column' => 'action', 'type' => 'int'),
            'is_webapp' => array('column' => 'is_webapp', 'type' => 'int'),
        ));
    }

    $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
        . $field . ' `key`, ' . badash_binary_sum('total_flux') . ' sort_flux, '
        . badash_binary_sum('up_flux') . ' up_flux, '
        . badash_binary_sum('down_flux') . ' down_flux, '
        . badash_binary_sum('`count`') . ' cnt '
        . 'from ' . $table . $where . ' group by `key` order by sort_flux limit ' . $limit;
    $sql = 'select `key`, i(sort_flux) sort_flux, i(up_flux) up_flux, i(down_flux) down_flux, i(cnt) cnt from (' . $inner . ')';

    $query = badash_query_id('top_flux', array($start, $end, $period, $dim, $limit));
    $ret = badash_sql($query, $sql, false, array());
    if ($ret === null) {
        return null;
    }
    $rows = badash_rows($ret);
    foreach ($rows as $index => $row) {
        $up = isset($row['up_flux']) ? badash_num($row['up_flux']) : 0;
        $down = isset($row['down_flux']) ? badash_num($row['down_flux']) : 0;
        $rows[$index]['up_flux'] = $up;
        $rows[$index]['down_flux'] = $down;
        $rows[$index]['flux'] = $up + $down;
        $rows[$index]['cnt'] = isset($row['cnt']) ? badash_num($row['cnt']) : 0;
        unset($rows[$index]['sort_flux']);
    }
    usort($rows, function ($a, $b) {
        if ($a['flux'] == $b['flux']) {
            return 0;
        }
        return $a['flux'] < $b['flux'] ? 1 : -1;
    });

    if ($dim === 'user') {
        $users = array();
        foreach ($rows as $row) {
            $users[] = $row['key'];
        }
        $names = badash_reverse_user($users);
        foreach ($rows as $index => $row) {
            $rows[$index]['name'] = badash_display_name($names, $row['key']);
        }
    } else {
        foreach ($rows as $index => $row) {
            $groupKey = rtrim((string)$row['key'], '/');
            $parts = $groupKey === '' ? array() : explode('/', $groupKey);
            $rows[$index]['name'] = count($parts) > 0 ? end($parts) : (string)$row['key'];
        }
    }

    return array('start' => $start, 'end' => $end, 'period' => $period, 'dim' => $dim, 'rows' => $rows);
}

badash_register('badash_top_flux', __FILE__);
}
