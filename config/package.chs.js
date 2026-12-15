{
    "name": "行为洞察驾驶舱",
    "category": ["/custom/"],
    "system": {
        "lang": "chs",
        "env": "all",
        "inside": false
    },
    "description": "基于行为感知系统 mdd 中间表的全功能分析看板：流量与时长排行、流速趋势、域名与 HTTP 协议分析、上网行为、终端接入、风险终端与人员画像，并支持 JSON 数据导入、视图生成与表结构查看。",
    "author": "cus_insight 开发组",
    "size": "141K",
    "last_modify": "2026-12-15 15:45:00",
    "logo": "./img/logo.png",
    "background": "./img/app_bg.jpg",
    "color": "#2c58c9",
    "bbs_href": "",
    "preview": [
        "./img/preview-1.png",
        "./img/preview-2.png",
        "./img/preview-3.png"
    ],
    "history": [],
    "update_log": [
        "20261215-V1：修复中间表 binary(int64set) 字段直接 sum 导致流量/次数/时长为 0 或天文数字的问题，接入 extractor get_int64set 提取后再聚合并用外层 i() 输出",
        "20261215-V1：修复 distinct_count 返回二进制整数导致用户数显示为 0 或乱码的问题",
        "20261215-V1：修复风险终端排行误查 risk_report，改为查询 risk_term 并按 risk_name/risk_type 聚合",
        "20261215-V1：修复用户显示名反查传入完整组织路径的问题，改为取最后一段用户名反查",
        "20261215-V1：终端类型与共享接入改为 SQL 聚合，移除 PHP 手工二进制解码；修复按组流量排行组名重复",
        "20261022-v2：趋势按 5 分钟/1 小时/4 小时补全 288/24/6 个时间桶，修复 time_slice 解码",
        "20261022-v2：终端类型与共享接入改为 PHP 聚合，修复二进制计数显示为 0；终端名称改为 PC/Android/iOS 可读标签",
        "20261022-v2：页面模块与内容增加唯一 id 和独立 div 包装",
        "20261022-v1：图表流量改用 B/KB/MB/GB/TB 可读单位，不再显示为亿",
        "20261022-v1：总流量统一按上行+下行计算，概览与排行榜数据保持一致",
        "20261022-v6：修复 32 位 PHP 下流量、趋势与画像统计被截断为 2GB 的问题",
        "20261022-v6：数据表格新增字段排序、筛选联动、分页及每页条数切换",
        "20261021-v5：修复 api.sql@custom 参数传递错误，普通查询不再只返回 mdd 路径，恢复全站数据",
        "20261021-v5：修复风险概览、风险终端、人员画像误用 risk_term，改查 risk_report 并对 count 使用 i()",
        "20261021-v5：修复终端类型/共享接入使用 max 聚合、表结构接口返回空列的问题",
        "20261021-v4：修复排行类接口中 GROUP BY 字段与 SELECT 别名不一致导致的 not found ... in select fields 错误",
        "20261021-v3：修复 common.php 注释中的 */ 提前结束块注释，导致 launch.php 返回 HTTP 500 的问题",
        "20261021-v2：修复 SQL 根路径、重复加载保护与接口错误返回"
    ]
}
