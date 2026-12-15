<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 风险终端排行（risk_term）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';

if (!function_exists('badash_risk_rank')) {

function badash_risk_rank($params)
{
    list($start, $end) = badash_date_range($params);
    $limit = badash_int($params, 'limit', 10, 1, 500);
    $period = badash_allowed(badash_param($params, 'period', '1day'), array('1day', '1week', '1month'), '1day');
    $where = badash_where($params, array(
        'user' => '`user`',
        'site' => 'site',
        'risk_type' => 'risk_type',
        'risk_level' => array('column' => 'risk_level', 'type' => 'exact'),
    ));

    $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
        . 'risk_name `key`, risk_type, risk_level, '
        . badash_binary_sum('`count`') . ' cnt, distinct_count(`user`) user_cnt '
        . 'from ' . badash_table('risk_term', $period, $start, $end)
        . $where
        . ' group by `key`, risk_type, risk_level order by cnt limit ' . $limit;
    $sql = 'select `key`, risk_type, risk_level, i(cnt) cnt, i(user_cnt) user_cnt from (' . $inner . ')';

    $ret = badash_sql(badash_query_id('risk_rank', array($start, $end, $period, $limit)), $sql, false, array());
    if ($ret === null) {
        return null;
    }

    $rows = badash_rows_int(badash_rows($ret), 'cnt');
    foreach ($rows as $index => $row) {
        $rows[$index]['user_cnt'] = isset($row['user_cnt']) ? badash_i64($row['user_cnt']) : 0;
    }
    return array('start' => $start, 'end' => $end, 'period' => $period, 'rows' => $rows);
}

badash_register('badash_risk_rank', __FILE__);
}
