<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 应用时长 5 分钟时间片分布（user_serv_duration.duration_per_5min）。
 * int64set 共 288 个 5 分钟时间片，按 48 个一批提取聚合。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';

if (!function_exists('badash_duration_slice')) {

function badash_duration_slice($params)
{
    list($start, $end) = badash_date_range($params);
    $table = badash_table('user_serv_duration', '1day', $start, $end);
    $where = badash_where($params, array(
        'user' => '`user`',
        'site' => 'site',
        'line' => '`line`',
        'app' => 'serv',
        'terminal' => array('column' => 'terminal', 'type' => 'int'),
        'is_webapp' => array('column' => 'is_webapp', 'type' => 'int'),
    ));

    $total = 288;
    $batch = 48;
    $series = array();
    for ($index = 0; $index < $total; $index++) {
        $series[$index] = 0;
    }

    for ($offset = 0; $offset < $total; $offset += $batch) {
        $selects = array();
        $outer = array();
        for ($i = 0; $i < $batch; $i++) {
            $position = $offset + $i;
            $alias = 's' . $i;
            $selects[] = 'sum(' . badash_int64set_pos('duration_per_5min', $position) . ') ' . $alias;
            $outer[] = 'i(' . $alias . ') ' . $alias;
        }
        $inner = 'select /* COLLECT:collector.date@core */ ' . implode(', ', $selects)
            . ' from ' . $table . $where;
        $sql = 'select ' . implode(', ', $outer) . ' from (' . $inner . ')';
        $ret = badash_sql(
            badash_query_id('duration_slice', array($start, $end, $offset)),
            $sql,
            false,
            array()
        );
        if ($ret === null) {
            return null;
        }
        $rows = badash_rows($ret);
        if (count($rows) > 0) {
            for ($i = 0; $i < $batch; $i++) {
                $position = $offset + $i;
                $alias = 's' . $i;
                $series[$position] = isset($rows[0][$alias]) ? badash_num($rows[0][$alias]) : 0;
            }
        }
    }

    $rows = array();
    foreach ($series as $slice => $seconds) {
        $rows[] = array('time_slice' => $slice, 'seconds' => $seconds);
    }

    return array(
        'start' => $start,
        'end' => $end,
        'period' => '5min',
        'rows' => $rows,
    );
}

badash_register('badash_duration_slice', __FILE__);
}
