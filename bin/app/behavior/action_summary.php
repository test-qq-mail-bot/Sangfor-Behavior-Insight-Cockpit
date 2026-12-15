<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 行为汇总排行（action_summary，支持 1day/1week/1month）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';
require_once dirname(dirname(__DIR__)) . '/lib/reverse.php';

if (!function_exists('badash_action_summary')) {

function badash_action_summary($params)
{
    list($start, $end) = badash_date_range($params);
    $limit = badash_int($params, 'limit', 10, 1, 500);
    $period = badash_allowed(badash_param($params, 'period', '1day'), array('1day', '1week', '1month'), '1day');
    $dim = badash_allowed(badash_param($params, 'dim', 'categories'), array('categories', 'user'), 'categories');
    $where = badash_where($params, array(
        'user' => '`user`',
        'site' => 'site',
        'terminal' => array('column' => 'terminal', 'type' => 'int'),
        'action' => array('column' => 'action', 'type' => 'int'),
        'categories' => 'categories',
    ));
    $table = badash_table('action_summary', $period, $start, $end);

    if ($dim === 'user') {
        $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
            . '`user` `key`, ' . badash_binary_sum('`count`') . ' cnt, distinct_count(categories) category_cnt '
            . 'from ' . $table . $where . ' group by `key` order by cnt limit ' . $limit;
        $sql = 'select `key`, i(cnt) cnt, i(category_cnt) category_cnt from (' . $inner . ')';
        $ret = badash_sql(badash_query_id('action_summary_user', array($start, $end, $period, $limit)), $sql, false, array());
        if ($ret === null) {
            return null;
        }
        $rows = badash_rows_int(badash_rows($ret), 'cnt');
        $users = array();
        foreach ($rows as $index => $row) {
            $rows[$index]['category_cnt'] = isset($row['category_cnt']) ? badash_i64($row['category_cnt']) : 0;
            $users[] = isset($row['key']) ? $row['key'] : '';
        }
        $names = badash_reverse_user($users);
        foreach ($rows as $index => $row) {
            $rows[$index]['user_name'] = badash_display_name($names, $row['key']);
        }
        return array('start' => $start, 'end' => $end, 'period' => $period, 'dim' => $dim, 'rows' => $rows);
    }

    $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
        . 'categories `key`, ' . badash_binary_sum('`count`') . ' cnt, distinct_count(`user`) user_cnt '
        . 'from ' . $table . $where . ' group by `key` order by cnt limit ' . $limit;
    $sql = 'select `key`, i(cnt) cnt, i(user_cnt) user_cnt from (' . $inner . ')';
    $ret = badash_sql(badash_query_id('action_summary', array($start, $end, $period, $limit)), $sql, false, array());
    if ($ret === null) {
        return null;
    }
    $rows = badash_rows_int(badash_rows($ret), 'cnt');
    foreach ($rows as $index => $row) {
        $rows[$index]['user_cnt'] = isset($row['user_cnt']) ? badash_i64($row['user_cnt']) : 0;
    }
    return array('start' => $start, 'end' => $end, 'period' => $period, 'dim' => $dim, 'rows' => $rows);
}

badash_register('badash_action_summary', __FILE__);
}
