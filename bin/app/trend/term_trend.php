<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 终端接入按日趋势（term_type 1day 表逐日汇总）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';

if (!function_exists('badash_term_trend')) {

function badash_term_trend($params)
{
    list($start, $end) = badash_date_range($params);
    $where = badash_where($params, array(
        'user' => '`user`',
        'site' => 'site',
        'terminal' => array('column' => 'terminal', 'type' => 'int'),
    ));

    $rows = badash_daily_series($start, $end, function ($day) use ($where) {
        $inner = 'select /* COLLECT:collector.date@core */ ' . badash_binary_sum('mt_count') . ' cnt '
            . 'from ' . badash_table('term_type', '1day', $day, $day) . $where;
        $sql = 'select i(cnt) cnt from (' . $inner . ')';
        $ret = badash_sql(badash_query_id('term_trend', array($day, $where)), $sql, false, array());
        if ($ret === null) {
            return 0;
        }
        $list = badash_rows($ret);
        return count($list) > 0 && isset($list[0]['cnt']) ? badash_num($list[0]['cnt']) : 0;
    }, 31);

    return array('start' => $start, 'end' => $end, 'rows' => $rows);
}

badash_register('badash_term_trend', __FILE__);
}
