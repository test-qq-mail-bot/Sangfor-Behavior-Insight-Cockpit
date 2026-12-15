<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 组流速趋势（group_flux_trend，支持 5min/1hour/4hour）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';

if (!function_exists('badash_group_flux_trend')) {

function badash_group_flux_trend($params)
{
    list($start, $end) = badash_date_range($params);
    $period = badash_allowed(badash_param($params, 'period', '1hour'), array('5min', '1hour', '4hour'), '1hour');
    $table = badash_table('group_flux_trend', $period, $start, $end);
    $where = badash_where($params, array(
        'group' => '`group`',
        'site' => 'site',
        'line' => '`line`',
        'app' => 'serv_app',
        'terminal' => array('column' => 'terminal', 'type' => 'int'),
        'action' => array('column' => 'action', 'type' => 'int'),
        'is_webapp' => array('column' => 'is_webapp', 'type' => 'int'),
    ));

    $inner = 'select /* COLLECT:collector.date@core */ time_slice, '
        . 'sum(up_flux) up_flux, sum(down_flux) down_flux, sum(total_flux) total_flux, sum(`count`) cnt '
        . 'from ' . $table . $where . ' group by time_slice';
    $sql = 'select i(time_slice) time_slice, i(up_flux) up_flux, i(down_flux) down_flux, '
        . 'i(total_flux) total_flux, i(cnt) cnt from (' . $inner . ')';

    $ret = badash_sql(badash_query_id('group_flux_trend', array($start, $end, $period)), $sql, false, array());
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
        $total = isset($row['total_flux']) ? badash_num($row['total_flux']) : ($up + $down);
        $series[$slice] = array(
            'time_slice' => $slice,
            'up_flux' => $up,
            'down_flux' => $down,
            'total_flux' => $total,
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

badash_register('badash_group_flux_trend', __FILE__);
}
