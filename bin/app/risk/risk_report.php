<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 风险报表（risk_report）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';
require_once dirname(dirname(__DIR__)) . '/lib/reverse.php';

if (!function_exists('badash_risk_report')) {

function badash_risk_report($params)
{
    list($start, $end) = badash_date_range($params);
    $limit = badash_int($params, 'limit', 10, 1, 500);
    $period = badash_allowed(badash_param($params, 'period', '1day'), array('1day', '1week', '1month'), '1day');
    $where = badash_where($params, array(
        'user' => '`user`',
        'risk_type' => 'risk_type',
    ));

    $inner = 'select /* COLLECT:collector.date@core */ /* ORDER:int64_desc */ '
        . 'risk_type, risk_content, sum(`count`) cnt, distinct_count(`user`) user_cnt '
        . 'from ' . badash_table('risk_report', $period, $start, $end)
        . $where
        . ' group by risk_type, risk_content order by cnt limit ' . $limit;
    $sql = 'select risk_type, risk_content, i(cnt) cnt, i(user_cnt) user_cnt from (' . $inner . ')';

    $ret = badash_sql(badash_query_id('risk_report', array($start, $end, $period, $limit)), $sql, false, array());
    if ($ret === null) {
        return null;
    }

    $rows = badash_rows_int(badash_rows($ret), 'cnt');
    foreach ($rows as $index => $row) {
        $rows[$index]['user_cnt'] = isset($row['user_cnt']) ? badash_i64($row['user_cnt']) : 0;
        $rows[$index]['users'] = array();
        $rows[$index]['user_names'] = '';
    }

    /*
     * 风险报表的主表是“风险类型 + 内容”聚合，用户希望知道具体涉及谁。
     * 再按风险项查询 user 维度，并在 PHP 中合并，避免改变主排行的计数口径。
     */
    $pairClauses = array();
    foreach ($rows as $row) {
        $riskType = isset($row['risk_type']) ? (string)$row['risk_type'] : '';
        $riskContent = isset($row['risk_content']) ? (string)$row['risk_content'] : '';
        if ($riskType !== '' || $riskContent !== '') {
            $pairClauses[] = "((risk_type = '" . badash_escape($riskType) . "') and (risk_content = '"
                . badash_escape($riskContent) . "'))";
        }
    }
    if (count($pairClauses) > 0) {
        $userWhere = $where === ''
            ? ' where (' . implode(' or ', $pairClauses) . ')'
            : $where . ' and (' . implode(' or ', $pairClauses) . ')';
        $userInner = 'select /* COLLECT:collector.date@core */ '
            . 'risk_type, risk_content, `user` `key`, sum(`count`) cnt '
            . 'from ' . badash_table('risk_report', $period, $start, $end)
            . $userWhere
            . ' group by risk_type, risk_content, `key` order by cnt limit 20000';
        $userSql = 'select risk_type, risk_content, `key`, i(cnt) cnt from (' . $userInner . ')';
        $userRet = badash_sql(
            badash_query_id('risk_report_users', array($start, $end, $period, md5(implode('|', $pairClauses)))),
            $userSql,
            false,
            array()
        );
        if ($userRet === null) {
            return null;
        }
        $userRows = badash_rows_int(badash_rows($userRet), 'cnt');
        $userMap = array();
        $userKeys = array();
        foreach ($userRows as $userRow) {
            $riskType = isset($userRow['risk_type']) ? (string)$userRow['risk_type'] : '';
            $riskContent = isset($userRow['risk_content']) ? (string)$userRow['risk_content'] : '';
            $userKey = isset($userRow['key']) ? (string)$userRow['key'] : '';
            if ($userKey === '') {
                continue;
            }
            $pairKey = $riskType . "\x1f" . $riskContent;
            if (!isset($userMap[$pairKey])) {
                $userMap[$pairKey] = array();
            }
            if (!isset($userMap[$pairKey][$userKey])) {
                $userMap[$pairKey][$userKey] = 0;
            }
            $userMap[$pairKey][$userKey] += isset($userRow['cnt']) ? badash_num($userRow['cnt']) : 0;
            $userKeys[$userKey] = true;
        }
        $names = badash_reverse_user(array_keys($userKeys));
        foreach ($rows as $index => $row) {
            $pairKey = (isset($row['risk_type']) ? $row['risk_type'] : '') . "\x1f"
                . (isset($row['risk_content']) ? $row['risk_content'] : '');
            $users = array();
            if (isset($userMap[$pairKey])) {
                foreach ($userMap[$pairKey] as $userKey => $cnt) {
                    $users[] = array(
                        'key' => $userKey,
                        'user_name' => badash_display_name($names, $userKey),
                        'cnt' => $cnt,
                    );
                }
                usort($users, function ($a, $b) {
                    if ($a['cnt'] == $b['cnt']) {
                        return 0;
                    }
                    return $a['cnt'] < $b['cnt'] ? 1 : -1;
                });
            }
            $userNames = array();
            foreach ($users as $user) {
                $userNames[] = $user['user_name'];
            }
            $rows[$index]['users'] = $users;
            $rows[$index]['user_names'] = implode('、', $userNames);
        }
    }
    return array('start' => $start, 'end' => $end, 'period' => $period, 'rows' => $rows);
}

badash_register('badash_risk_report', __FILE__);
}
