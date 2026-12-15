<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 终端类型排行（term_type）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';

if (!function_exists('badash_term_rank')) {

function badash_term_rank($params)
{
    list($start, $end) = badash_date_range($params);
    $limit = badash_int($params, 'limit', 10, 1, 500);

    $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
        . 'terminal `key`, ' . badash_binary_sum('mt_count') . ' cnt, distinct_count(`user`) user_cnt '
        . 'from ' . badash_table('term_type', '1day', $start, $end)
        . ' group by `key` order by cnt limit ' . $limit;
    $sql = 'select `key`, i(cnt) cnt, i(user_cnt) user_cnt from (' . $inner . ')';

    $ret = badash_sql(badash_query_id('term_rank', array($start, $end, $limit)), $sql, false, array());
    if ($ret === null) {
        return null;
    }

    $rows = array();
    foreach (badash_rows($ret) as $row) {
        $key = isset($row['key']) ? (string)$row['key'] : '';
        $cnt = isset($row['cnt']) ? badash_i64($row['cnt']) : 0;
        $userCnt = isset($row['user_cnt']) ? badash_i64($row['user_cnt']) : 0;
        $rows[] = array(
            'key' => $key,
            'cnt' => $cnt,
            'user_cnt' => $userCnt,
            'terminal_label' => badash_terminal_label($key),
        );
    }

    return array('start' => $start, 'end' => $end, 'rows' => $rows);
}

badash_register('badash_term_rank', __FILE__);
}
