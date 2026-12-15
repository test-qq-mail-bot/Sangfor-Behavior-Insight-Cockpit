<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 域名访问排行（domain_access）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';

if (!function_exists('badash_domain_rank')) {

function badash_domain_rank($params)
{
    list($start, $end) = badash_date_range($params);
    $limit = badash_int($params, 'limit', 10, 1, 500);
    $period = badash_allowed(badash_param($params, 'period', '1day'), array('1day', '1week', '1month'), '1day');
    $where = badash_where($params, array(
        'user' => '`user`',
        'site' => 'site',
        'line' => '`line`',
        'domain' => array('column' => 'domain', 'type' => 'exact'),
    ));

    $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
        . 'domain `key`, ' . badash_binary_sum('total_flux') . ' sort_flux, '
        . badash_binary_sum('up_flux') . ' up_flux, '
        . badash_binary_sum('down_flux') . ' down_flux, '
        . badash_binary_sum('`count`') . ' cnt, '
        . badash_binary_sum('seconds') . ' seconds, distinct_count(`user`) user_cnt '
        . 'from ' . badash_table('domain_access', $period, $start, $end)
        . $where
        . ' group by `key` order by sort_flux limit ' . $limit;
    $sql = 'select `key`, i(sort_flux) sort_flux, i(up_flux) up_flux, i(down_flux) down_flux, '
        . 'i(cnt) cnt, i(seconds) seconds, i(user_cnt) user_cnt from (' . $inner . ')';

    $ret = badash_sql(badash_query_id('domain_rank', array($start, $end, $period, $limit)), $sql, false, array());
    if ($ret === null) {
        return null;
    }
    $rows = badash_rows($ret);
    foreach ($rows as $index => $row) {
        $up = isset($row['up_flux']) ? badash_num($row['up_flux']) : 0;
        $down = isset($row['down_flux']) ? badash_num($row['down_flux']) : 0;
        $rows[$index]['up_flux'] = $up;
        $rows[$index]['down_flux'] = $down;
        $rows[$index]['flux'] = $up + $down;
        $rows[$index]['cnt'] = isset($row['cnt']) ? badash_num($row['cnt']) : 0;
        $rows[$index]['seconds'] = isset($row['seconds']) ? badash_num($row['seconds']) : 0;
        $rows[$index]['user_cnt'] = isset($row['user_cnt']) ? badash_i64($row['user_cnt']) : 0;
        unset($rows[$index]['sort_flux']);
    }
    usort($rows, function ($a, $b) {
        if ($a['flux'] == $b['flux']) {
            return 0;
        }
        return $a['flux'] < $b['flux'] ? 1 : -1;
    });

    return array('start' => $start, 'end' => $end, 'period' => $period, 'rows' => $rows);
}

badash_register('badash_domain_rank', __FILE__);
}
