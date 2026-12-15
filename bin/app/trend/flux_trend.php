<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 用户流速趋势（user_flux_trend，支持 5min/1hour/4hour）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';

if (!function_exists('badash_flux_trend')) {

function badash_flux_trend($params)
{
    list($start, $end) = badash_date_range($params);
    $period = badash_allowed(badash_param($params, 'period', '1hour'), array('5min', '1hour', '4hour'), '1hour');
    $table = badash_table('user_flux_trend', $period, $start, $end);

    $inner = 'select /* COLLECT:collector.date@core */ time_slice, '
        . 'sum(up_flux) up_flux, sum(down_flux) down_flux, sum(`count`) cnt '
        . 'from ' . $table . ' group by time_slice';
    $sql = 'select i(time_slice) time_slice, i(up_flux) up_flux, i(down_flux) down_flux, i(cnt) cnt from (' . $inner . ')';

    $ret = badash_sql(badash_query_id('flux_trend', array($start, $end, $period)), $sql, false, array());
    if ($ret === null) {
        return null;
    }
    $rows = badash_rows($ret);

    $slices = badash_period_slices($period);
    $series = array();
    for ($index = 0; $index < $slices; $index++) {
        $series[$index] = array(
            'time_slice' => $index,
            'up_flux' => 0,
            'down_flux' => 0,
            'total_flux' => 0,
            'cnt' => 0,
        );
    }
    foreach ($rows as $row) {
        $slice = (int)badash_i64($row['time_slice']);
        if ($slice < 0 || $slice >= $slices) {
            continue;
        }
        $up = isset($row['up_flux']) ? badash_num($row['up_flux']) : 0;
        $down = isset($row['down_flux']) ? badash_num($row['down_flux']) : 0;
        $series[$slice] = array(
            'time_slice' => $slice,
            'up_flux' => $up,
            'down_flux' => $down,
            'total_flux' => $up + $down,
            'cnt' => isset($row['cnt']) ? badash_num($row['cnt']) : 0,
        );
    }
    ksort($series);

    return array(
        'start' => $start,
        'end' => $end,
        'period' => $period,
        'rows' => array_values($series),
    );
}

badash_register('badash_flux_trend', __FILE__);
}
