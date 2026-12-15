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

    $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
        . '`user` `key`, max(days) days, distinct_count(terminal) terminal_cnt, distinct_count(site) site_cnt '
        . 'from ' . badash_table('user_active', '1day', $start, $end)
        . $where . ' group by `key` order by days limit ' . $limit;
    $sql = 'select `key`, i(days) days, i(terminal_cnt) terminal_cnt, i(site_cnt) site_cnt from (' . $inner . ')';

    $ret = badash_sql(badash_query_id('user_active', array($start, $end, $limit)), $sql, false, array());
    if ($ret === null) {
        return null;
    }
    $rows = badash_rows_int(badash_rows($ret), 'days');
    $users = array();
    foreach ($rows as $index => $row) {
        $rows[$index]['terminal_cnt'] = isset($row['terminal_cnt']) ? badash_i64($row['terminal_cnt']) : 0;
        $rows[$index]['site_cnt'] = isset($row['site_cnt']) ? badash_i64($row['site_cnt']) : 0;
        $users[] = isset($row['key']) ? $row['key'] : '';
    }
    $names = badash_reverse_user($users);
    foreach ($rows as $index => $row) {
        $rows[$index]['user_name'] = badash_display_name($names, $row['key']);
    }
    return array('start' => $start, 'end' => $end, 'rows' => $rows);
}

badash_register('badash_user_active', __FILE__);
}
