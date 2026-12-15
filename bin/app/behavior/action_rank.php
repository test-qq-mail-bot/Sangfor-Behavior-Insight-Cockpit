<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 上网行为类别排行（action_collect）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';

if (!function_exists('badash_action_rank')) {

function badash_action_rank($params)
{
    list($start, $end) = badash_date_range($params);
    $limit = badash_int($params, 'limit', 10, 1, 500);
    $period = badash_allowed(badash_param($params, 'period', '1day'), array('1day', '1week', '1month'), '1day');
    $dim = badash_allowed(
        badash_param($params, 'dim', 'categories'),
        array('categories', 'emailtype', 'chatype', 'keyword', 'sendtype', 'filetype'),
        'categories'
    );
    $where = badash_where($params, array(
        'user' => '`user`',
        'site' => 'site',
        'terminal' => array('column' => 'terminal', 'type' => 'int'),
        'action' => array('column' => 'action', 'type' => 'int'),
        'categories' => 'categories',
        'emailtype' => 'emailtype',
        'chatype' => 'chatype',
        'keyword' => 'keyword',
        'sendtype' => 'sendtype',
        'filetype' => 'filetype',
    ));
    $table = badash_table('action_collect', $period, $start, $end);

    if ($dim === 'categories') {
        $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
            . 'categories `key`, ' . badash_binary_sum('`count`') . ' cnt, distinct_count(`user`) user_cnt '
            . 'from ' . $table . $where . ' group by `key` order by cnt limit ' . $limit;
        $sql = 'select `key`, i(cnt) cnt, i(user_cnt) user_cnt from (' . $inner . ')';
    } else {
        $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
            . '`' . $dim . '` `key`, categories, ' . badash_binary_sum('`count`') . ' cnt, distinct_count(`user`) user_cnt '
            . 'from ' . $table . $where . ' group by `key`, categories order by cnt limit ' . $limit;
        $sql = 'select `key`, categories, i(cnt) cnt, i(user_cnt) user_cnt from (' . $inner . ')';
    }

    $ret = badash_sql(badash_query_id('action_rank', array($start, $end, $period, $dim, $limit)), $sql, false, array());
    if ($ret === null) {
        return null;
    }

    $rows = badash_rows_int(badash_rows($ret), 'cnt');
    foreach ($rows as $index => $row) {
        $rows[$index]['user_cnt'] = isset($row['user_cnt']) ? badash_i64($row['user_cnt']) : 0;
    }
    return array(
        'start' => $start,
        'end' => $end,
        'period' => $period,
        'dim' => $dim,
        'rows' => $rows,
    );
}

badash_register('badash_action_rank', __FILE__);
}
