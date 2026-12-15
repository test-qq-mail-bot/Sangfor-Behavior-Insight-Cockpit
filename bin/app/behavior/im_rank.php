<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 即时通讯工具会话排行（im，1day 表）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';

if (!function_exists('badash_im_rank')) {

function badash_im_rank($params)
{
    list($start, $end) = badash_date_range($params);
    $limit = badash_int($params, 'limit', 10, 1, 500);

    $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
        . 'chatype `key`, ' . badash_binary_sum('`count`') . ' cnt, distinct_count(`user`) user_cnt, '
        . 'distinct_count(session) session_cnt '
        . 'from ' . badash_table('im', '1day', $start, $end)
        . ' group by `key` order by cnt limit ' . $limit;
    $sql = 'select `key`, i(cnt) cnt, i(user_cnt) user_cnt, i(session_cnt) session_cnt from (' . $inner . ')';

    $ret = badash_sql(badash_query_id('im_rank', array($start, $end, $limit)), $sql, false, array());
    if ($ret === null) {
        return null;
    }

    $rows = badash_rows_int(badash_rows($ret), 'cnt');
    foreach ($rows as $index => $row) {
        $rows[$index]['user_cnt'] = isset($row['user_cnt']) ? badash_i64($row['user_cnt']) : 0;
        $rows[$index]['session_cnt'] = isset($row['session_cnt']) ? badash_i64($row['session_cnt']) : 0;
    }
    return array('start' => $start, 'end' => $end, 'rows' => $rows);
}

badash_register('badash_im_rank', __FILE__);
}
