<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 域名访问排行（domain_access）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';
require_once dirname(dirname(__DIR__)) . '/lib/reverse.php';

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

    /*
     * domain_access 的 serv_app 存的是 /应用类型/具体应用/ 路径。
     * 单独查询域名所属应用，避免把同一域名的流量重复计入域名排行。
     */
    $domainClauses = array();
    foreach ($rows as $row) {
        $domain = isset($row['key']) ? (string)$row['key'] : '';
        if ($domain !== '') {
            $domainClauses[] = "(domain = '" . badash_escape($domain) . "')";
        }
    }
    $appsByDomain = array();
    if (count($domainClauses) > 0) {
        $appWhere = $where === ''
            ? ' where (' . implode(' or ', $domainClauses) . ')'
            : $where . ' and (' . implode(' or ', $domainClauses) . ')';
        $appInner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
            . 'domain, serv_app, ' . badash_binary_sum('total_flux') . ' sort_flux, '
            . badash_binary_sum('up_flux') . ' up_flux, '
            . badash_binary_sum('down_flux') . ' down_flux, '
            . badash_binary_sum('`count`') . ' cnt, '
            . badash_binary_sum('seconds') . ' seconds, distinct_count(`user`) user_cnt '
            . 'from ' . badash_table('domain_access', $period, $start, $end)
            . $appWhere
            . ' group by domain, serv_app order by sort_flux limit 10000';
        $appSql = 'select domain, serv_app, i(sort_flux) sort_flux, i(up_flux) up_flux, '
            . 'i(down_flux) down_flux, i(cnt) cnt, i(seconds) seconds, i(user_cnt) user_cnt '
            . 'from (' . $appInner . ')';
        $appRet = badash_sql(
            badash_query_id('domain_apps', array($start, $end, $period, md5(implode('|', $domainClauses)))),
            $appSql,
            false,
            array()
        );
        if ($appRet === null) {
            return null;
        }
        $appRows = badash_rows($appRet);
        $servApps = array();
        foreach ($appRows as $appRow) {
            if (isset($appRow['serv_app']) && $appRow['serv_app'] !== '') {
                $servApps[] = $appRow['serv_app'];
            }
        }
        $appInfo = badash_reverse_app_info($servApps);
        foreach ($appRows as $appRow) {
            $domain = isset($appRow['domain']) ? (string)$appRow['domain'] : '';
            $servApp = isset($appRow['serv_app']) ? (string)$appRow['serv_app'] : '';
            if ($domain === '' || $servApp === '') {
                continue;
            }
            $info = isset($appInfo[$servApp]) ? $appInfo[$servApp] : array();
            $up = isset($appRow['up_flux']) ? badash_num($appRow['up_flux']) : 0;
            $down = isset($appRow['down_flux']) ? badash_num($appRow['down_flux']) : 0;
            if (!isset($appsByDomain[$domain])) {
                $appsByDomain[$domain] = array();
            }
            $appsByDomain[$domain][] = array(
                'serv_app' => $servApp,
                'app_type' => isset($info['app_type']) && $info['app_type'] !== '' ? $info['app_type'] : '未识别',
                'app_name' => isset($info['app_name']) && $info['app_name'] !== '' ? $info['app_name'] : '未识别',
                'flux' => $up + $down,
                'up_flux' => $up,
                'down_flux' => $down,
                'cnt' => isset($appRow['cnt']) ? badash_num($appRow['cnt']) : 0,
                'seconds' => isset($appRow['seconds']) ? badash_num($appRow['seconds']) : 0,
                'user_cnt' => isset($appRow['user_cnt']) ? badash_i64($appRow['user_cnt']) : 0,
            );
        }
    }

    foreach ($rows as $index => $row) {
        $domain = isset($row['key']) ? (string)$row['key'] : '';
        $apps = isset($appsByDomain[$domain]) ? $appsByDomain[$domain] : array();
        usort($apps, function ($a, $b) {
            if ($a['flux'] == $b['flux']) {
                return 0;
            }
            return $a['flux'] < $b['flux'] ? 1 : -1;
        });
        $typeNames = array();
        $appNames = array();
        foreach ($apps as $app) {
            if (!in_array($app['app_type'], $typeNames, true)) {
                $typeNames[] = $app['app_type'];
            }
            if (!in_array($app['app_name'], $appNames, true)) {
                $appNames[] = $app['app_name'];
            }
        }
        $rows[$index]['apps'] = $apps;
        $rows[$index]['app_type_names'] = $typeNames;
        $rows[$index]['app_names'] = $appNames;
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
