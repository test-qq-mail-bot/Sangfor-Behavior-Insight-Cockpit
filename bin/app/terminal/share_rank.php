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
        . '`user` `key`, terminal, max(' . badash_int64set('shared_tm_count') . ') shared_cnt '
        . 'from ' . badash_table('share_access', $period, $start, $end)
        . $where
        . ' group by `key`, terminal order by shared_cnt limit ' . $limit;
    $sql = 'select `key`, terminal, i(shared_cnt) shared_cnt from (' . $inner . ')';

    $ret = badash_sql(badash_query_id('share_rank', array($start, $end, $period, $limit)), $sql, false, array());
    if ($ret === null) {
        return null;
    }

    $rows = array();
    foreach (badash_rows($ret) as $row) {
        $userKey = isset($row['key']) ? (string)$row['key'] : '';
        $terminal = isset($row['terminal']) ? (string)$row['terminal'] : '';
        $rows[] = array(
            'key' => $userKey,
            'terminal' => $terminal,
            'shared_cnt' => isset($row['shared_cnt']) ? badash_i64($row['shared_cnt']) : 0,
            'terminal_label' => badash_terminal_label($terminal),
        );
    }

    $users = array();
    foreach ($rows as $row) {
        $users[] = $row['key'];
    }
    $names = badash_reverse_user($users);
    foreach ($rows as $index => $row) {
        $rows[$index]['user_name'] = badash_display_name($names, $row['key']);
    }

    return array('start' => $start, 'end' => $end, 'period' => $period, 'rows' => $rows);
}

badash_register('badash_share_rank', __FILE__);
}
