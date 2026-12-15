<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 应用时长 TOP 排行（user_serv_duration）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';
require_once dirname(dirname(__DIR__)) . '/lib/reverse.php';

if (!function_exists('badash_top_duration')) {

function badash_top_duration($params)
{
    list($start, $end) = badash_date_range($params);
    $limit = badash_int($params, 'limit', 10, 1, 500);
    $period = badash_allowed(badash_param($params, 'period', '1day'), array('1day', '1week', '1month'), '1day');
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
        . '`user` `key`, serv, ' . badash_binary_sum('seconds') . ' seconds, '
        . badash_binary_sum('up_flux') . ' up_flux, '
        . badash_binary_sum('down_flux') . ' down_flux '
        . 'from ' . badash_table('user_serv_duration', $period, $start, $end)
        . $durationWhere
        . ' group by `key`, serv order by seconds limit ' . $limit;
    $sql = 'select `key`, serv, i(seconds) seconds, i(up_flux) up_flux, i(down_flux) down_flux from (' . $inner . ')';

    $ret = badash_sql(badash_query_id('top_duration', array($start, $end, $period, $limit)), $sql, false, array());
    if ($ret === null) {
        return null;
    }
    $rows = badash_rows_int(badash_rows($ret), 'seconds');
    foreach ($rows as $index => $row) {
        $up = isset($row['up_flux']) ? badash_num($row['up_flux']) : 0;
        $down = isset($row['down_flux']) ? badash_num($row['down_flux']) : 0;
        $rows[$index]['up_flux'] = $up;
        $rows[$index]['down_flux'] = $down;
        $rows[$index]['flux'] = $up + $down;
    }

    $servs = array();
    foreach ($rows as $row) {
        if (isset($row['serv'])) {
            $servs[] = $row['serv'];
        }
    }
    $servNames = badash_reverse_app($servs);

    $users = array();
    foreach ($rows as $row) {
        $users[] = $row['key'];
    }
    $userNames = badash_reverse_user($users);

    foreach ($rows as $index => $row) {
        $rows[$index]['user_name'] = badash_display_name($userNames, $row['key']);
        $rows[$index]['serv_name'] = badash_display_name($servNames, $row['serv']);
    }

    return array('start' => $start, 'end' => $end, 'period' => $period, 'rows' => $rows);
}

badash_register('badash_top_duration', __FILE__);
}
