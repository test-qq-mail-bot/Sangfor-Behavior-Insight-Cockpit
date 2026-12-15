<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 应用行为趋势（action_trend，支持 1hour/4hour）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';

if (!function_exists('badash_action_trend')) {

function badash_action_trend($params)
{
    list($start, $end) = badash_date_range($params);
    $period = badash_allowed(badash_param($params, 'period', '1hour'), array('1hour', '4hour'), '1hour');
    $table = badash_table('action_trend', $period, $start, $end);
    $where = badash_where($params, array(
        'user' => '`user`',
        'site' => 'site',
        'terminal' => array('column' => 'terminal', 'type' => 'int'),
        'action' => array('column' => 'action', 'type' => 'int'),
        'categories' => 'categories',
    ));

    $inner = 'select /* COLLECT:collector.date@core */ time_slice, sum(`count`) cnt '
        . 'from ' . $table . $where . ' group by time_slice';
    $sql = 'select i(time_slice) time_slice, i(cnt) cnt from (' . $inner . ')';

    $ret = badash_sql(badash_query_id('action_trend', array($start, $end, $period)), $sql, false, array());
    if ($ret === null) {
        return null;
    }
    $rows = badash_rows($ret);
    $slices = badash_period_slices($period);
    $series = array();
    for ($index = 0; $index < $slices; $index++) {
        $series[$index] = array('time_slice' => $index, 'cnt' => 0);
    }
    foreach ($rows as $row) {
        $slice = (int)badash_i64($row['time_slice']);
        if ($slice < 0 || $slice >= $slices) {
            continue;
        }
        $series[$slice]['cnt'] = isset($row['cnt']) ? badash_num($row['cnt']) : 0;
    }
    ksort($series);

    return array(
        'start' => $start,
        'end' => $end,
        'period' => $period,
        'rows' => array_values($series),
    );
}

badash_register('badash_action_trend', __FILE__);
}
