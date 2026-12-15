<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 风险按日趋势（优先 risk_term，缺数据时回退 risk_report）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';

if (!function_exists('badash_risk_trend')) {

function badash_risk_trend($params)
{
    list($start, $end) = badash_date_range($params);
    $termWhere = badash_where($params, array(
        'user' => '`user`',
        'site' => 'site',
        'risk_type' => 'risk_type',
        'risk_level' => array('column' => 'risk_level', 'type' => 'exact'),
    ));
    $reportWhere = badash_where($params, array(
        'user' => '`user`',
        'risk_type' => 'risk_type',
    ));

    $rows = badash_daily_series($start, $end, function ($day) use ($termWhere, $reportWhere) {
        $inner = 'select /* COLLECT:collector.date@core */ ' . badash_binary_sum('`count`') . ' cnt '
            . 'from ' . badash_table('risk_term', '1day', $day, $day) . $termWhere;
        $sql = 'select i(cnt) cnt from (' . $inner . ')';
        $ret = badash_sql(badash_query_id('risk_trend_term', array($day, $termWhere)), $sql, false, array());
        $value = 0;
        if ($ret !== null) {
            $list = badash_rows($ret);
            $value = count($list) > 0 && isset($list[0]['cnt']) ? badash_num($list[0]['cnt']) : 0;
        }
        if ($value > 0) {
            return $value;
        }
        $reportInner = 'select /* COLLECT:collector.date@core */ sum(`count`) cnt '
            . 'from ' . badash_table('risk_report', '1day', $day, $day) . $reportWhere;
        $reportSql = 'select i(cnt) cnt from (' . $reportInner . ')';
        $reportRet = badash_sql(badash_query_id('risk_trend_report', array($day, $reportWhere)), $reportSql, false, array());
        if ($reportRet === null) {
            return 0;
        }
        $reportList = badash_rows($reportRet);
        return count($reportList) > 0 && isset($reportList[0]['cnt']) ? badash_num($reportList[0]['cnt']) : 0;
    }, 31);

    return array('start' => $start, 'end' => $end, 'rows' => $rows);
}

badash_register('badash_risk_trend', __FILE__);
}
