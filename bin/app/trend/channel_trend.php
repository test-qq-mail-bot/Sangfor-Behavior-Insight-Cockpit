<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 通道流速趋势（channel_midtable，5min），同时返回通道流量排行。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';

if (!function_exists('badash_channel_trend')) {

function badash_channel_trend($params)
{
    list($start, $end) = badash_date_range($params);
    $table = badash_table('channel_midtable', '5min', $start, $end);
    $where = badash_where($params, array(
        'line' => '`line`',
        'channel' => 'channel_path',
    ));

    $inner = 'select /* COLLECT:collector.date@core */ time_slice, '
        . 'sum(total_users) total_users, sum(active_users) active_users, '
        . 'sum(up_flux) up_flux, sum(down_flux) down_flux, sum(total_flux) total_flux '
        . 'from ' . $table . $where . ' group by time_slice';
    $sql = 'select i(time_slice) time_slice, i(total_users) total_users, i(active_users) active_users, '
        . 'i(up_flux) up_flux, i(down_flux) down_flux, i(total_flux) total_flux from (' . $inner . ')';

    $ret = badash_sql(badash_query_id('channel_trend', array($start, $end)), $sql, false, array());
    if ($ret === null) {
        return null;
    }
    $rows = badash_rows($ret);

    $series = array();
    for ($index = 0; $index < 288; $index++) {
        $series[$index] = array(
            'time_slice' => $index,
            'total_users' => 0,
            'active_users' => 0,
            'up_flux' => 0,
            'down_flux' => 0,
            'total_flux' => 0,
        );
    }
    foreach ($rows as $row) {
        $slice = (int)badash_i64($row['time_slice']);
        if ($slice < 0 || $slice >= 288) {
            continue;
        }
        $up = isset($row['up_flux']) ? badash_num($row['up_flux']) : 0;
        $down = isset($row['down_flux']) ? badash_num($row['down_flux']) : 0;
        $series[$slice] = array(
            'time_slice' => $slice,
            'total_users' => isset($row['total_users']) ? badash_num($row['total_users']) : 0,
            'active_users' => isset($row['active_users']) ? badash_num($row['active_users']) : 0,
            'up_flux' => $up,
            'down_flux' => $down,
            'total_flux' => isset($row['total_flux']) ? badash_num($row['total_flux']) : ($up + $down),
        );
    }
    ksort($series);

    $channelInner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
        . 'channel_path `key`, sum(total_flux) sort_flux, sum(up_flux) up_flux, sum(down_flux) down_flux, '
        . 'max(total_users) total_users, max(active_users) active_users '
        . 'from ' . $table . $where . ' group by `key` order by sort_flux limit 10';
    $channelSql = 'select `key`, i(sort_flux) sort_flux, i(up_flux) up_flux, i(down_flux) down_flux, '
        . 'i(total_users) total_users, i(active_users) active_users from (' . $channelInner . ')';
    $channelRet = badash_sql(badash_query_id('channel_rank', array($start, $end)), $channelSql, false, array());
    $channels = array();
    if ($channelRet !== null) {
        foreach (badash_rows($channelRet) as $row) {
            $up = isset($row['up_flux']) ? badash_num($row['up_flux']) : 0;
            $down = isset($row['down_flux']) ? badash_num($row['down_flux']) : 0;
            $channels[] = array(
                'key' => isset($row['key']) ? (string)$row['key'] : '',
                'flux' => $up + $down,
                'up_flux' => $up,
                'down_flux' => $down,
                'total_users' => isset($row['total_users']) ? badash_num($row['total_users']) : 0,
                'active_users' => isset($row['active_users']) ? badash_num($row['active_users']) : 0,
            );
        }
    }
    usort($channels, function ($a, $b) {
        if ($a['flux'] == $b['flux']) {
            return 0;
        }
        return $a['flux'] < $b['flux'] ? 1 : -1;
    });

    return array(
        'start' => $start,
        'end' => $end,
        'period' => '5min',
        'rows' => array_values($series),
        'channels' => $channels,
    );
}

badash_register('badash_channel_trend', __FILE__);
}
