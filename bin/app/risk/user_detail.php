<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 人员画像二级详情。
 * 所有查询都使用精确用户路径，避免 contain 把相似用户名混在一起。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';
require_once dirname(dirname(__DIR__)) . '/lib/reverse.php';

if (!function_exists('badash_user_detail')) {

function badash_user_detail($params)
{
    list($start, $end) = badash_date_range($params);
    $user = trim((string)badash_param($params, 'user', ''));
    if ($user === '') {
        badash_last_error('user is required');
        return null;
    }
    /*
     * user 列在平台 SQL 中是层级/集合类型，直接使用 = 不会命中；
     * contain() 才是平台支持的匹配写法。contain 是包含匹配，所以
     * 下面仍按完整 user 路径分组，并在 PHP 中过滤出精确用户。
     */
    $userWhere = ' where (contain(`user`) = \'' . badash_escape($user) . '\')';

    $riskInner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
        . '`user` `user_key`, risk_type, risk_content, sum(`count`) cnt '
        . 'from ' . badash_table('risk_report', '1day', $start, $end)
        . $userWhere
        . ' group by `user_key`, risk_type, risk_content order by cnt limit 1000';
    $riskSql = 'select `user_key`, risk_type, risk_content, i(cnt) cnt from (' . $riskInner . ')';
    $riskRet = badash_sql(
        badash_query_id('user_detail_risk', array($start, $end, $user)),
        $riskSql,
        false,
        array()
    );
    if ($riskRet === null) {
        return null;
    }
    $riskRows = array();
    foreach (badash_rows_int(badash_rows($riskRet), 'cnt') as $row) {
        if (isset($row['user_key']) && $row['user_key'] === $user) {
            unset($row['user_key']);
            $riskRows[] = $row;
        }
    }

    $actionInner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
        . '`user` `user_key`, categories `key`, ' . badash_binary_sum('`count`') . ' cnt '
        . 'from ' . badash_table('action_collect', '1day', $start, $end)
        . $userWhere
        . ' group by `user_key`, `key` order by cnt limit 1000';
    $actionSql = 'select `user_key`, `key`, i(cnt) cnt from (' . $actionInner . ')';
    $actionRet = badash_sql(
        badash_query_id('user_detail_action', array($start, $end, $user)),
        $actionSql,
        false,
        array()
    );
    if ($actionRet === null) {
        return null;
    }
    $actionRows = array();
    foreach (badash_rows_int(badash_rows($actionRet), 'cnt') as $row) {
        if (isset($row['user_key']) && $row['user_key'] === $user) {
            unset($row['user_key']);
            $actionRows[] = $row;
        }
    }

    $domainInner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
        . '`user` `user_key`, domain `key`, serv_app, ' . badash_binary_sum('total_flux') . ' sort_flux, '
        . badash_binary_sum('up_flux') . ' up_flux, '
        . badash_binary_sum('down_flux') . ' down_flux, '
        . badash_binary_sum('`count`') . ' cnt, '
        . badash_binary_sum('seconds') . ' seconds '
        . 'from ' . badash_table('domain_access', '1day', $start, $end)
        . $userWhere
        . ' group by `user_key`, `key`, serv_app order by sort_flux limit 1000';
    $domainSql = 'select `user_key`, `key`, serv_app, i(sort_flux) sort_flux, i(up_flux) up_flux, '
        . 'i(down_flux) down_flux, i(cnt) cnt, i(seconds) seconds from (' . $domainInner . ')';
    $domainRet = badash_sql(
        badash_query_id('user_detail_domain', array($start, $end, $user)),
        $domainSql,
        false,
        array()
    );
    if ($domainRet === null) {
        return null;
    }
    $domainRows = array();
    foreach (badash_rows($domainRet) as $row) {
        if (isset($row['user_key']) && $row['user_key'] === $user) {
            unset($row['user_key']);
            $domainRows[] = $row;
        }
    }
    $servApps = array();
    foreach ($domainRows as $index => $row) {
        $up = isset($row['up_flux']) ? badash_num($row['up_flux']) : 0;
        $down = isset($row['down_flux']) ? badash_num($row['down_flux']) : 0;
        $domainRows[$index]['flux'] = $up + $down;
        $domainRows[$index]['up_flux'] = $up;
        $domainRows[$index]['down_flux'] = $down;
        $domainRows[$index]['cnt'] = isset($row['cnt']) ? badash_num($row['cnt']) : 0;
        $domainRows[$index]['seconds'] = isset($row['seconds']) ? badash_num($row['seconds']) : 0;
        $domainRows[$index]['domain'] = isset($row['key']) ? $row['key'] : '';
        unset($domainRows[$index]['sort_flux']);
        if (isset($row['serv_app']) && $row['serv_app'] !== '') {
            $servApps[] = $row['serv_app'];
        }
    }
    $appInfo = badash_reverse_app_info($servApps);
    foreach ($domainRows as $index => $row) {
        $servApp = isset($row['serv_app']) ? (string)$row['serv_app'] : '';
        $info = isset($appInfo[$servApp]) ? $appInfo[$servApp] : array();
        $domainRows[$index]['app_type'] = isset($info['app_type']) && $info['app_type'] !== ''
            ? $info['app_type'] : '未识别';
        $domainRows[$index]['app_name'] = isset($info['app_name']) && $info['app_name'] !== ''
            ? $info['app_name'] : '未识别';
    }

    $riskTermInner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
        . '`user` `user_key`, risk_name `key`, risk_type, risk_level, ' . badash_binary_sum('`count`') . ' cnt '
        . 'from ' . badash_table('risk_term', '1day', $start, $end)
        . $userWhere
        . ' group by `user_key`, `key`, risk_type, risk_level order by cnt limit 1000';
    $riskTermSql = 'select `user_key`, `key`, risk_type, risk_level, i(cnt) cnt from (' . $riskTermInner . ')';
    $riskTermRet = badash_sql(
        badash_query_id('user_detail_risk_term', array($start, $end, $user)),
        $riskTermSql,
        false,
        array()
    );
    $riskTermRows = array();
    if ($riskTermRet !== null) {
        foreach (badash_rows_int(badash_rows($riskTermRet), 'cnt') as $row) {
            if (isset($row['user_key']) && $row['user_key'] === $user) {
                unset($row['user_key']);
                $riskTermRows[] = $row;
            }
        }
    }

    $riskTotal = 0;
    foreach ($riskRows as $row) {
        $riskTotal += isset($row['cnt']) ? badash_num($row['cnt']) : 0;
    }
    $actionTotal = 0;
    foreach ($actionRows as $row) {
        $actionTotal += isset($row['cnt']) ? badash_num($row['cnt']) : 0;
    }
    $domainTotal = 0;
    foreach ($domainRows as $row) {
        $domainTotal += isset($row['cnt']) ? badash_num($row['cnt']) : 0;
    }
    $riskTermTotal = 0;
    foreach ($riskTermRows as $row) {
        $riskTermTotal += isset($row['cnt']) ? badash_num($row['cnt']) : 0;
    }

    $names = badash_reverse_user(array($user));
    return array(
        'start' => $start,
        'end' => $end,
        'user' => $user,
        'user_name' => badash_display_name($names, $user),
        'risk_cnt' => $riskTotal,
        'action_cnt' => $actionTotal,
        'domain_cnt' => $domainTotal,
        'risk_term_cnt' => $riskTermTotal,
        'risks' => $riskRows,
        'actions' => $actionRows,
        'domains' => $domainRows,
        'risk_terms' => $riskTermRows,
    );
}

badash_register('badash_user_detail', __FILE__);
}
