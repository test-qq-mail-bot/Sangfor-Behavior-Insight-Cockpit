<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 本地 JSON/JSONL 文件上传导入（先校验预览，再写入临时文件并调用 t_load）。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';
require_once dirname(dirname(__DIR__)) . '/lib/import.php';

if (!function_exists('badash_upload_import')) {

function badash_upload_import($params)
{
    $table = badash_normalize_table(badash_param($params, 'table', ''));
    $content = array_key_exists('content', $params) ? $params['content'] : '';
    $app = preg_replace('/[^a-z0-9_]/', '', strtolower((string)badash_param($params, 'app', 'cus_insight')));
    $date = badash_normalize_import_date(badash_param($params, 'date', date('Ymd')));
    $previewOnly = !empty($params['preview']);

    if ($table === '') {
        badash_error('upload: table is required');
        return null;
    }
    if (!is_string($content) && !is_array($content)) {
        badash_error('upload: content must be JSON text or array');
        return null;
    }
    if (is_array($content)) {
        $lines = array();
        foreach ($content as $item) {
            $lines[] = json_encode($item, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        }
    } else {
        $raw = $content;
        $lines = preg_split('/\r\n|\r|\n/', $raw);
    }
    if (!is_array($lines)) {
        $lines = array();
    }

    $bytes = 0;
    $parsed = array();
    $columns = array();
    $lineNo = 0;
    foreach ($lines as $line) {
        $lineNo++;
        $text = trim((string)$line);
        if ($text === '') {
            continue;
        }
        $bytes += strlen($text) + 1;
        if ($bytes > 8 * 1024 * 1024) {
            badash_error('upload: content exceeds 8MB limit');
            return null;
        }
        $decoded = json_decode($text, true);
        if (json_last_error() !== JSON_ERROR_NONE || !is_array($decoded)) {
            badash_error('upload: invalid JSON at line ' . $lineNo . ': ' . json_last_error_msg());
            return null;
        }
        if (count($parsed) < 5) {
            $parsed[] = $decoded;
        }
        if (count($columns) === 0) {
            foreach ($decoded as $key => $value) {
                $columns[] = (string)$key;
            }
        }
    }

    $lineCount = count(array_filter($lines, function ($line) {
        return trim((string)$line) !== '';
    }));
    if ($lineCount === 0) {
        badash_error('upload: content is empty');
        return null;
    }

    $summary = array(
        'table' => $table,
        'lines' => $lineCount,
        'bytes' => $bytes,
        'columns' => $columns,
        'sample' => $parsed,
        'date' => $date,
        'app' => $app,
    );
    if ($previewOnly) {
        $summary['preview'] = true;
        return $summary;
    }

    $dir = badash_store_root() . '/tmp';
    if (!is_dir($dir)) {
        @mkdir($dir, 0775, true);
    }
    if (!is_dir($dir) || !is_writable($dir)) {
        badash_error('upload: tmp directory is not writable: ' . $dir);
        return null;
    }
    $filename = 'import_' . preg_replace('/[^a-z0-9_]/i', '_', $table) . '_' . $date . '_' . uniqid() . '.json';
    $tmpPath = $dir . '/' . $filename;
    $normalized = array();
    foreach ($lines as $line) {
        $text = trim((string)$line);
        if ($text !== '') {
            $normalized[] = $text;
        }
    }
    if (@file_put_contents($tmpPath, implode("\n", $normalized)) === false) {
        badash_error('upload: failed to write temp file');
        return null;
    }

    $result = badash_import_execute($table, $tmpPath, $date, $app);
    if ($result === null) {
        @unlink($tmpPath);
        return null;
    }
    @unlink($tmpPath);
    $summary['result'] = 'ok';
    $summary['source'] = 'upload';
    return $summary;
}

badash_register('badash_upload_import', __FILE__);
}
