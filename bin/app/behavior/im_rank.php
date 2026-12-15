<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 即时通讯工具会话排行（im，1day 表）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';
require_once dirname(dirname(__DIR__)) . '/lib/reverse.php';

if (!function_exists('badash_im_rank')) {

function badash_im_rank($params)
{
    list($start, $end) = badash_date_range($params);
    $limit = badash_int($params, 'limit', 10, 1, 500);
    $dim = badash_allowed(badash_param($params, 'dim', 'chatype'), array('chatype', 'user', 'session'), 'chatype');
    $where = badash_where($params, array(
        'user' => '`user`',
        'site' => 'site',
        'action' => array('column' => 'action', 'type' => 'int'),
        'chatype' => array('column' => 'chatype', 'type' => 'exact'),
    ));
    $table = badash_table('im', '1day', $start, $end);

    if ($dim === 'user') {
        $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
            . '`user` `key`, ' . badash_binary_sum('`count`') . ' cnt, '
            . 'distinct_count(chatype) chatype_cnt, distinct_count(session) session_cnt '
            . 'from ' . $table . $where . ' group by `key` order by cnt limit ' . $limit;
        $sql = 'select `key`, i(cnt) cnt, i(chatype_cnt) chatype_cnt, i(session_cnt) session_cnt from (' . $inner . ')';
    } elseif ($dim === 'session') {
        $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
            . '`user` `key`, chatype, session, ' . badash_binary_sum('`count`') . ' cnt '
            . 'from ' . $table . $where . ' group by `key`, chatype, session order by cnt limit ' . $limit;
        $sql = 'select `key`, chatype, session, i(cnt) cnt from (' . $inner . ')';
    } else {
        $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
            . 'chatype `key`, ' . badash_binary_sum('`count`') . ' cnt, distinct_count(`user`) user_cnt, '
            . 'distinct_count(session) session_cnt '
            . 'from ' . $table . $where . ' group by `key` order by cnt limit ' . $limit;
        $sql = 'select `key`, i(cnt) cnt, i(user_cnt) user_cnt, i(session_cnt) session_cnt from (' . $inner . ')';
    }

    $ret = badash_sql(badash_query_id('im_rank', array($start, $end, $dim, $limit)), $sql, false, array());
    if ($ret === null) {
        return null;
    }

    $rows = badash_rows_int(badash_rows($ret), 'cnt');
    if ($dim === 'user') {
        $users = array();
        foreach ($rows as $index => $row) {
            $rows[$index]['chatype_cnt'] = isset($row['chatype_cnt']) ? badash_i64($row['chatype_cnt']) : 0;
            $rows[$index]['session_cnt'] = isset($row['session_cnt']) ? badash_i64($row['session_cnt']) : 0;
            $users[] = isset($row['key']) ? $row['key'] : '';
        }
        $names = badash_reverse_user($users);
        foreach ($rows as $index => $row) {
            $rows[$index]['user_name'] = badash_display_name($names, $row['key']);
        }
    } elseif ($dim === 'session') {
        $users = array();
        foreach ($rows as $index => $row) {
            $users[] = isset($row['key']) ? $row['key'] : '';
        }
        $names = badash_reverse_user($users);
        foreach ($rows as $index => $row) {
            $rows[$index]['user_name'] = badash_display_name($names, $row['key']);
        }
    } else {
        foreach ($rows as $index => $row) {
            $rows[$index]['user_cnt'] = isset($row['user_cnt']) ? badash_i64($row['user_cnt']) : 0;
            $rows[$index]['session_cnt'] = isset($row['session_cnt']) ? badash_i64($row['session_cnt']) : 0;
        }
    }
    return array('start' => $start, 'end' => $end, 'dim' => $dim, 'rows' => $rows);
}

badash_register('badash_im_rank', __FILE__);
}
