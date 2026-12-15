<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 应用时长分布（user_serv_duration）。
 * 原实现的 288 个时间片只能在 1day 表中读取，既没有应用维度，
 * 也无法和用户看到的“应用时长”对应；这里改为按应用汇总。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';
require_once dirname(dirname(__DIR__)) . '/lib/reverse.php';

if (!function_exists('badash_duration_slice')) {

function badash_duration_slice($params)
{
    list($start, $end) = badash_date_range($params);
    $limit = badash_int($params, 'limit', 500, 1, 500);
    $where = badash_where($params, array(
        'user' => '`user`',
        'site' => 'site',
        'line' => '`line`',
        'app' => 'serv',
        'terminal' => array('column' => 'terminal', 'type' => 'int'),
        'is_webapp' => array('column' => 'is_webapp', 'type' => 'int'),
    ));
    $durationWhere = $where === ''
        ? " where (serv != '/') and (serv != '')"
        : $where . " and (serv != '/') and (serv != '')";
    $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
        . 'serv `key`, ' . badash_binary_sum('seconds') . ' sort_seconds, '
        . badash_binary_sum('up_flux') . ' up_flux, '
        . badash_binary_sum('down_flux') . ' down_flux, '
        . 'distinct_count(`user`) user_cnt '
        . 'from ' . badash_table('user_serv_duration', '1day', $start, $end)
        . $durationWhere
        . ' group by `key` order by sort_seconds limit ' . $limit;
    $sql = 'select `key`, i(sort_seconds) sort_seconds, i(up_flux) up_flux, '
        . 'i(down_flux) down_flux, i(user_cnt) user_cnt from (' . $inner . ')';
    $ret = badash_sql(badash_query_id('duration_distribution', array($start, $end, $limit)), $sql, false, array());
    if ($ret === null) {
        return null;
    }

    $rows = badash_rows($ret);
    $servs = array();
    foreach ($rows as $index => $row) {
        $up = isset($row['up_flux']) ? badash_num($row['up_flux']) : 0;
        $down = isset($row['down_flux']) ? badash_num($row['down_flux']) : 0;
        $rows[$index]['seconds'] = isset($row['sort_seconds']) ? badash_num($row['sort_seconds']) : 0;
        $rows[$index]['up_flux'] = $up;
        $rows[$index]['down_flux'] = $down;
        $rows[$index]['flux'] = $up + $down;
        $rows[$index]['user_cnt'] = isset($row['user_cnt']) ? badash_i64($row['user_cnt']) : 0;
        $rows[$index]['serv'] = isset($row['key']) ? $row['key'] : '';
        unset($rows[$index]['sort_seconds']);
        if ($rows[$index]['serv'] !== '') {
            $servs[] = $rows[$index]['serv'];
        }
    }
    $servNames = badash_reverse_app($servs);
    foreach ($rows as $index => $row) {
        $rows[$index]['serv_name'] = badash_display_name($servNames, $row['serv']);
    }

    return array(
        'start' => $start,
        'end' => $end,
        'period' => '1day',
        'rows' => $rows,
    );
}

badash_register('badash_duration_slice', __FILE__);
}
