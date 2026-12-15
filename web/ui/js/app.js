(function () {
    'use strict';

    var APP_ID = 'cus_insight';
    var LAUNCH_URL = window.CUS_LAUNCH_URL || '/launch.php';
    var TABLE_LIMIT = 500;
    var TOKEN = '';
    var querySeq = 0;
    var domSeq = 0;

    function nextDomId(prefix) {
        domSeq += 1;
        return (prefix || 'ui') + '-' + domSeq;
    }

    function getUrlParam(name) {
        var href = window.location.href;
        try {
            href = parent.location.href;
        } catch (error) {
            href = window.location.href;
        }
        var reg = new RegExp('(^|\\?|&)' + name + '=([^&#]*)(\\s|&|$|#)', 'i');
        if (reg.test(href)) {
            return decodeURIComponent(RegExp.$2);
        }
        return '';
    }

    function uid() {
        querySeq += 1;
        return 'Query_' + (new Date()).getTime() + querySeq;
    }

    var state = {
        start: '',
        end: '',
        active: 'overview'
    };

    var PERIOD_DAY = [['1day', '按天'], ['1week', '按周'], ['1month', '按月']];
    var PERIOD_TREND = [['5min', '5 分钟'], ['1hour', '1 小时'], ['4hour', '4 小时']];
    var ACTION_OPTIONS = [['', '全部'], ['0', '允许(0)'], ['1', '拒绝(1)']];

    var CATEGORY_ZH = {
        '/WEB_REQUEST/': '网站请求',
        '/OUT_FILE/': '外发文件',
        '/FORUM/POST/': '论坛发帖',
        '/M_BLOG/': '微博发帖',
        '/IM_SEND/': '聊天发送',
        '/IM_RECV/': '聊天接收',
        '/MAIL_SEND/': '邮件发送',
        '/MAIL_RECV/': '邮件接收',
        '/WEB_REQUEST/SEARCH_KEYWORD/': '搜索关键字',
        '/WEB_REQUEST/OUT_FILE/': '网页上传文件'
    };

    var EMAILTYPE_ZH = {
        'mail_recv': '接收邮件',
        'mail_send': '发送邮件',
        'web_mail': '网页邮件'
    };

    var SENDTYPE_ZH = {
        'upfile_http': 'HTTP上传文件',
        'upfile_ftp': 'FTP上传',
        'upfile_wechat': '微信传文件',
        'upfile_wechatweb': '微信 Web版传文件',
        'upfile_qq': 'QQ传文件',
        'upfile_wecom': '企业微信传文件',
        'upfile_wecomweb': '企业微信 Web版传文件',
        'upfile_dingtalk': '钉钉传文件',
        'upfile_dingtalkweb': '钉钉 Web版传文件',
        'upfile_feishu': '飞书传文件',
        'upfile_feishuweb': '飞书 Web版传文件',
        'upfile_tencentqidian': '腾讯企点传文件',
        'upfile_tencentqidianweb': '腾讯企点 Web版传文件',
        'upfile_tim': 'TIM传文件',
        'upfile_pocketassistant': '口袋助理传文件',
        'upfile_pocketassistantweb': '口袋助理 Web版传文件',
        'upfile_viber': 'Viber传文件',
        'upfile_viberweb': 'Viber Web版传文件',
        'upfile_skype': 'Skype传文件',
        'upfile_zalo': 'Zalo传文件',
        'upfile_zaloweb': 'Zalo Web版传文件',
        'upfile_teams': 'Teams传文件',
        'upfile_teamsweb': 'Teams Web版传文件',
        'upfile_skypeforbusiness': 'Skype企业版传文件',
        'upfile_skypeforbusinessweb': 'Skype企业版 Web版传文件',
        'upfile_aliwangwang': '阿里旺旺传文件',
        'upfile_aliwangwangweb': '阿里旺旺 Web版传文件',
        'upfile_aliworkbench': '千牛传文件',
        'upfile_aliworkbenchweb': '千牛 Web版传文件',
        'upfile_welink': 'WeLink传文件',
        'upfile_line': 'Line传文件',
        'upfile_whatsapp': 'WhatsApp传文件',
        'upfile_whatsappweb': 'WhatsApp Web版传文件',
        'upfile_foxmail': 'Foxmail客户端传文件',
        'upfile_outlook': 'Outlook客户端传文件',
        'upfile_outlookweb': 'Outlook Web版传文件',
        'upfile_163qiyeemailweb': '163企业邮箱 Web版传文件',
        'upfile_qqemailweb': 'QQ邮箱传文件',
        'upfile_gmailmailweb': 'Gmail邮箱传文件',
        'upfile_exchangeemailweb': 'Exchange邮箱 Web版传文件',
        'upfile_baidunetdisk': '百度网盘传文件',
        'upfile_baidunetdiskweb': '百度网盘 Web版传文件',
        'upfile_wpsoffice': 'WPS Office传文件',
        'upfile_office365web': 'Office365 Web版传文件',
        'upfile_word': 'Word传文件',
        'upfile_udisk': 'U盘及移动硬盘传文件',
        'upfile_printer': '打印机',
        'upfile_custom': '自定义应用传文件',
        'upfile_mailmaster': '网易邮箱大师客户端传文件',
        'upfile_coremail': 'CoreMail客户端传文件',
        'upfile_alimail': '阿里邮箱客户端传文件',
        'upfile_thurnderbird': 'ThunderBird客户端传文件',
        'upfile_mailmasterweb': '网易邮箱传文件',
        'upfile_189emailweb': '189邮箱传文件',
        'upfile_139emailweb': '139邮箱传文件',
        'upfile_126emailweb': '126邮箱传文件',
        'upfile_yeahemailweb': 'Yeah邮箱传文件',
        'upfile_sinaemailweb': '新浪邮箱传文件',
        'upfile_icloudmailweb': 'iCloud邮箱传文件',
        'upfile_sohumailweb': '搜狐邮箱传文件',
        'upfile_yahoomailweb': '雅虎邮箱传文件',
        'upfile_21cnmailweb': '21CN邮箱传文件',
        'upfile_263mailweb': '263邮箱传文件',
        'upfile_aliyunmailweb': '阿里云邮箱传文件',
        'upfile_aolmailweb': 'AOL邮箱传文件',
        'upfile_dingtalkmailweb': '钉钉邮箱传文件',
        'upfile_hotmailmailweb': 'Hotmail邮箱传文件',
        'upfile_tommailweb': 'TOM邮箱传文件',
        'upfile_emclient': 'eM Client 客户端传文件',
        'upfile_alimailweb': '阿里邮箱 Web版传文件',
        'upfile_alibabaclouddrive': '阿里云盘传文件',
        'upfile_alibabaclouddriveenterpriseedition': '阿里云盘企业版传文件',
        'upfile_alibabaclouddriveweb': '阿里云盘 Web版传文件',
        'upfile_alibabaclouddriveenterpriseeditionweb': '阿里云盘企业版 Web版传文件',
        'upfile_360securityclouddisk': '360安全云盘传文件',
        'upfile_tianyiclouddisk': '天翼云网盘传文件',
        'upfile_tianyiclouddiskweb': '天翼云网盘 Web版传文件',
        'upfile_nutstore': '坚果云传文件',
        'upfile_nutstoreweb': '坚果云 Web版传文件',
        'upfile_lenovoenterpriseclouddisk': '联想企业云盘传文件',
        'upfile_lenovoenterpriseclouddiskweb': '联想企业云盘 Web版传文件',
        'upfile_quarkclouddrive': '夸克网盘传文件',
        'upfile_quarkclouddriveweb': '夸克网盘 Web版传文件',
        'upfile_thunderboltclouddisk': '迅雷云盘传文件',
        'upfile_thunderboltclouddiskweb': '迅雷云盘 Web版传文件',
        'upfile_onedrive': 'Microsoft OneDrive传文件',
        'upfile_icloud': 'iCloud传文件',
        'upfile_icloudweb': 'iCloud Web版传文件',
        'upfile_115lifeweb': '115生活 Web版传文件',
        'upfile_lanzouweb': '蓝奏云 Web版传文件',
        'upfile_weiyunweb': '微云 Web版传文件',
        'upfile_dropboxweb': 'DropBox Web版传文件',
        'upfile_googledriveweb': 'Google Drive Web版传文件',
        'upfile_huaweicloudweb': '华为云 Web版传文件',
        'upfile_huatudsm': '华途DSM传文件',
        'upfile_ip-guard': 'IP-guard传文件',
        'upfile_wpsofficeweb': 'WPS Office Web版传文件',
        'upfile_shimo': '石墨文档传文件',
        'upfile_shimoweb': '石墨文档 Web版传文件',
        'upfile_yuque': '语雀文档传文件',
        'upfile_yuqueweb': '语雀文档 Web版传文件',
        'upfile_tencentdocs': '腾讯文档传文件',
        'upfile_tencentdocsweb': '腾讯文档 Web版传文件',
        'upfile_vdiclinet': 'VDI 客户端传文件',
        'upfile_powerpoint': 'PowerPoint传文件',
        'upfile_excel': 'Excel传文件',
        'upfile_youdaocloudnotes': '有道云笔记传文件',
        'upfile_youdaocloudnotesweb': '有道云笔记 Web版传文件',
        'upfile_evernote': '印象笔记传文件',
        'upfile_evernoteweb': '印象笔记 Web版传文件',
        'upfile_wiznote': '为知笔记传文件',
        'upfile_wiznoteweb': '为知笔记 Web版传文件',
        'upfile_microsoftonenote': 'Microsoft OneNote传文件',
        'upfile_flomo': 'Flomo卡片笔记传文件',
        'upfile_flomoweb': 'Flomo卡片笔记 Web版传文件',
        'upfile_wolai': 'wolai笔记传文件',
        'upfile_wolaiweb': 'wolai笔记 Web版传文件',
        'upfile_notion': 'Notion传文件',
        'upfile_notionweb': 'Notion Web版传文件',
        'upfile_zoom': 'Zoom传文件',
        'upfile_tencentmeeting': '腾讯会议传文件',
        'upfile_xylink': '小鱼易连传文件',
        'upfile_voovmeeting': '腾讯会议国际版传文件',
        'upfile_amazonchime': 'Amazon Chime传文件',
        'upfile_ciscowebex': 'Cisco Webex传文件',
        'upfile_ciscowebexweb': 'Cisco Webex Web版传文件',
        'upfile_googlemeeting': 'Google Meeting Web版传文件',
        'upfile_voovmeetingweb': 'VooV Meeting Web版传文件',
        'upfile_filezilla': 'FileZilla传文件',
        'upfile_xftp': 'Xftp传文件',
        'upfile_winscp': 'WinSCP传文件',
        'upfile_mstsc': 'Mstsc传文件',
        'upfile_todesk': 'ToDesk传文件',
        'upfile_sunloginclient': '向日葵远程控制传文件',
        'upfile_anydesk': 'AnyDesk传文件',
        'upfile_xshell': 'Xshell传文件',
        'upfile_mobaxterm': 'MobaXterm传文件',
        'upfile_googlechrome': 'Google Chrome传文件',
        'upfile_microsoftedge': 'Microsoft Edge传文件',
        'upfile_firefox': '火狐浏览器传文件',
        'upfile_qqbrowser': 'QQ浏览器传文件',
        'upfile_internetexplorer': 'IE浏览器传文件',
        'upfile_sogouexplorer': '搜狗浏览器传文件',
        'upfile_liebaoexplorer': '猎豹浏览器传文件',
        'upfile_maxthon': '傲游浏览器传文件',
        'upfile_aschrome': '类Chrome浏览器传文件',
        'upfile_360explorer': '360安全浏览器传文件',
        'upfile_360chrome': '360极速浏览器传文件',
        'upfile_deepseekweb': 'DeepSeek Web版传文件',
        'upfile_chatgptweb': 'ChatGPT Web版传文件',
        'upfile_kimichatweb': 'Kimichat Web版传文件',
        'upfile_doubao': '豆包传文件',
        'upfile_doubaoweb': '豆包 Web版传文件',
        'upfile_tongyiqianwenweb': '通义千问 Web版传文件',
        'upfile_hailuoaiweb': '海螺 AI Web版传文件',
        'upfile_chatglmweb': '智谱清言 Web版传文件',
        'upfile_iflytekspark': '讯飞星火传文件',
        'upfile_iflyteksparkweb': '讯飞星火 Web版传文件',
        'upfile_baichuanaiweb': '百川智脑 Web版传文件',
        'upfile_erniebotweb': '文心一言 Web版传文件',
        'upfile_whispertranscribeweb': 'WhisperTranscribe Web版传文件',
        'upfile_lovelablabsweb': 'Lovable Labs Web版传文件',
        'upfile_supabaseaiweb': 'Supabase AI Web版传文件',
        'upfile_veo3aiweb': 'Veo 3 AI Web版传文件',
        'upfile_canvaiweb': 'Canva AI Web版传文件',
        'upfile_openartaiweb': 'OpenArt AI Web版传文件',
        'upfile_figaprofessionalaiweb': 'Figma Professional AI Web版传文件',
        'upfile_gammaaiweb': 'Gamma AI Web版传文件',
        'upfile_claudeaiweb': 'Claude AI Web版传文件',
        'upfile_googlegeminiaiweb': 'Google Gemini AI Web版传文件',
        'upfile_copilotaiweb': 'Copilot AI Web版传文件',
        'upfile_grokaiweb': 'Grok AI Web版传文件',
        'upfile_git': 'Git传文件'
    };

    var IM_TOOL_ZH = {
        '1745869726': '网络侧应用',
        '2280760705': 'MSN',
        '2125814356': '雅虎通',
        '2459007459': 'Google-talk',
        '413291356': '移动飞信',
        '4025321117': 'WebQQ',
        '4042287821': '微信网页版',
        '442179936': '企业QQ&企点',
        '3929913843': 'Web-MSN',
        '2752806093': '终端侧应用',
        '79487742': '微信',
        '3497105270': '微信 Web版',
        '3317314584': 'QQ',
        '777601336': '企业微信',
        '2698709994': '企业微信 Web版',
        '1193570770': '钉钉',
        '2475528545': '钉钉 Web版',
        '3037707220': '飞书',
        '253604722': '飞书 Web版',
        '4216775975': '腾讯企点',
        '133268235': '腾讯企点 Web版',
        '1293331056': 'TIM',
        '2361121228': '口袋助理',
        '240070904': '口袋助理 Web版',
        '713588153': 'Viber',
        '3404602363': 'Viber Web版',
        '3514529313': 'Skype',
        '89751898': 'Zalo',
        '216488802': 'Zalo Web版',
        '2584344199': 'Teams',
        '1399625586': 'Teams Web版',
        '2496406980': 'Skype企业版',
        '70772164': 'Skype企业版 Web版',
        '2854522930': '阿里旺旺',
        '862581771': '阿里旺旺 Web版',
        '3626900901': '千牛',
        '3203882335': '千牛 Web版',
        '2637969772': 'WeLink',
        '2900054845': 'Line',
        '2899007231': 'WhatsApp',
        '317284916': 'WhatsApp Web版'
    };

    var HTTPTYPE_ZH = {
        'HTTPS': '加密网页',
        'HTTP': '普通网页',
        'HTTP_GET': '获取网页',
        'HTTP_POST': '提交网页',
        'HTTP_DOWN_FILE': '下载文件',
        'HTTP_POST_FILE': '上传文件',
        'HTTP_OTHER': '其他网页协议',
        'HTTP-GET': '获取网页',
        'HTTP-POST': '提交网页',
        'HTTP-DOWN-FILE': '下载文件',
        'HTTP-POST-FILE': '上传文件'
    };

    var APP_TERM_ZH = {
        'IM': '即时通讯',
        'IM传文件': '即时通讯传文件',
        'P2P': '点对点',
        'P2P流媒体': '点对点流媒体',
        'Web流媒体': '网页流媒体',
        'DNS': '域名解析',
        'SSL数据': '加密数据',
        '办公OA': '办公自动化',
        'IT行业': '信息技术行业',
        'IT相关': '信息技术相关',
        'IP站点': 'IP地址站点'
    };

    var RISK_LEVEL_ZH = {
        'high': '高',
        'medium': '中',
        'low': '低',
        'critical': '严重',
        'info': '提示',
        'unknown': '未知'
    };

    var RISK_TYPE_ZH = {
        '/BEHAVIOR_FEATURE/': '行为特征',
        '/KEYWORD/': '关键字',
        '/关键字/': '关键字',
        'BEHAVIOR_FEATURE': '行为特征',
        'KEYWORD': '关键字'
    };

    function annotateLabel(value, map) {
        var text = value === undefined || value === null ? '' : String(value);
        if (!text) {
            return text;
        }
        if (Object.prototype.hasOwnProperty.call(map, text)) {
            return text + '(' + map[text] + ')';
        }
        return text;
    }

    function annotateCategories(value) {
        return annotateLabel(value, CATEGORY_ZH);
    }

    function annotateEmailType(value) {
        return annotateLabel(value, EMAILTYPE_ZH);
    }

    function annotateSendType(value) {
        return annotateLabel(value, SENDTYPE_ZH);
    }

    function annotateHttpType(value) {
        return annotateLabel(value, HTTPTYPE_ZH);
    }

    function annotateAppTerm(value) {
        return annotateLabel(value, APP_TERM_ZH);
    }

    function annotateRiskLevel(value) {
        var text = value === undefined || value === null ? '' : String(value);
        if (!text) {
            return text;
        }
        var key = text.toLowerCase();
        if (Object.prototype.hasOwnProperty.call(RISK_LEVEL_ZH, key)) {
            return text + '(' + RISK_LEVEL_ZH[key] + ')';
        }
        return text;
    }

    function annotateChatype(value) {
        var text = value === undefined || value === null ? '' : String(value);
        if (!text) {
            return text;
        }
        if (Object.prototype.hasOwnProperty.call(IM_TOOL_ZH, text)) {
            return text + '(' + IM_TOOL_ZH[text] + ')';
        }
        if (text.charAt(0) === '/' && text.charAt(text.length - 1) === '/') {
            var parts = text.split('/');
            for (var i = 1; i < parts.length - 1; i++) {
                var id = parts[i];
                if (id && Object.prototype.hasOwnProperty.call(IM_TOOL_ZH, id)) {
                    parts[i] = id + '(' + IM_TOOL_ZH[id] + ')';
                }
            }
            return parts.join('/');
        }
        return text;
    }

    function annotateRiskType(value) {
        return annotateLabel(value, RISK_TYPE_ZH);
    }

    function annotateRiskContent(value) {
        var text = value === undefined || value === null ? '' : String(value);
        if (!text) {
            return text;
        }
        var prefixes = [
            ['/BEHAVIOR_FEATURE/', '行为特征'],
            ['/KEYWORD/', '关键字'],
            ['/关键字/', '关键字']
        ];
        for (var i = 0; i < prefixes.length; i++) {
            if (text.indexOf(prefixes[i][0]) === 0) {
                return prefixes[i][0] + '(' + prefixes[i][1] + ')' + text.slice(prefixes[i][0].length);
            }
        }
        return annotateLabel(text, RISK_TYPE_ZH);
    }

    function annotateByDim(value, dim) {
        if (dim === 'categories') {
            return annotateCategories(value);
        }
        if (dim === 'emailtype') {
            return annotateEmailType(value);
        }
        if (dim === 'chatype') {
            return annotateChatype(value);
        }
        if (dim === 'sendtype') {
            return annotateSendType(value);
        }
        return value === undefined || value === null ? '' : String(value);
    }

    function annotationFormatter(annotator) {
        return function (value) {
            if (value === undefined || value === null || value === '') {
                return '-';
            }
            return annotator(value);
        };
    }

    function joinLabelList(values, emptyText) {
        if (!values || !values.length) {
            return emptyText || '-';
        }
        return values.map(function (value) { return annotateAppTerm(value); }).join('、');
    }

    var panel = null;
    var statusEl = null;

    function pad(value) {
        return value < 10 ? '0' + value : '' + value;
    }

    function toInputDate(date) {
        return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
    }

    function toApiDate(value) {
        return String(value || '').replace(/[^0-9]/g, '');
    }

    function toDash(value) {
        var text = String(value || '');
        if (text.length === 8) {
            return text.slice(0, 4) + '-' + text.slice(4, 6) + '-' + text.slice(6, 8);
        }
        return text;
    }

    function formatLocalTime(date) {
        var value = date || new Date();
        return pad(value.getHours()) + ':' + pad(value.getMinutes()) + ':' + pad(value.getSeconds());
    }

    function formatLocalDateTime(date) {
        var value = date || new Date();
        return value.getFullYear() + '/' + pad(value.getMonth() + 1) + '/' + pad(value.getDate()) + ' ' + formatLocalTime(value);
    }

    function formatTrendLabel(slice, period) {
        if (typeof slice === 'string' && slice.indexOf(':') !== -1) {
            return slice;
        }
        var index = Math.max(0, parseInt(slice, 10) || 0);
        var stepMinutes = period === '5min' ? 5 : period === '4hour' ? 240 : 60;
        var minutes = index * stepMinutes;
        return pad(Math.floor(minutes / 60) % 24) + ':' + pad(minutes % 60);
    }

    function el(tag, cls, text) {
        var node = document.createElement(tag);
        if (cls) {
            node.className = cls;
        }
        if (text !== undefined && text !== null) {
            node.textContent = String(text);
        }
        return node;
    }

    function clear(node) {
        while (node.firstChild) {
            node.removeChild(node.firstChild);
        }
    }

    var ICONS = {
        grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
        bar: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        trend: '<path d="M3 17l6-6 4 4 8-9"/><path d="M17 6h4v4"/>',
        users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/>',
        globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
        code: '<path d="M8 6l-5 6 5 6M16 6l5 6-5 6M14 4l-4 16"/>',
        layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
        chat: '<path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a8 8 0 1 1 18 0z"/>',
        message: '<path d="M4 5h16v12H8l-4 4V5z"/>',
        device: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/>',
        share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>',
        shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
        bug: '<rect x="8" y="7" width="8" height="11" rx="4"/><path d="M12 3v4M4 10h4M16 10h4M4 15h4M16 15h4M6 6l2 2M18 6l-2 2"/>',
        alert: '<path d="M12 3l10 18H2L12 3z"/><path d="M12 9v5M12 17h.01"/>',
        user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
        upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
        table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
        activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
        database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>'
    };

    function iconNode(name) {
        var span = el('span', 'ico');
        span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
            (ICONS[name] || ICONS.grid) + '</svg>';
        return span;
    }

    function num(value) {
        var n = Number(value);
        if (!isFinite(n)) {
            n = 0;
        }
        return n.toLocaleString('zh-CN');
    }

    function bytes(value) {
        var n = Number(value);
        if (!isFinite(n) || n <= 0) {
            return '0 B';
        }
        var units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
        var index = 0;
        while (n >= 1024 && index < units.length - 1) {
            n = n / 1024;
            index++;
        }
        return (index === 0 ? n : n.toFixed(2)) + ' ' + units[index];
    }

    function duration(value) {
        var n = Number(value);
        if (!isFinite(n) || n <= 0) {
            return '0 秒';
        }
        if (n >= 86400) {
            return (n / 86400).toFixed(2) + ' 天';
        }
        if (n >= 3600) {
            return (n / 3600).toFixed(2) + ' 小时';
        }
        if (n >= 60) {
            return (n / 60).toFixed(1) + ' 分钟';
        }
        return Math.round(n) + ' 秒';
    }

    function chartBytes(value) {
        var n = Number(value);
        if (!isFinite(n) || n <= 0) {
            return '0 B';
        }
        var units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
        var index = 0;
        while (n >= 1024 && index < units.length - 1) {
            n = n / 1024;
            index++;
        }
        var digits = index === 0 ? 0 : (n >= 100 ? 1 : 2);
        return parseFloat(n.toFixed(digits)) + ' ' + units[index];
    }

    function chartDuration(value) {
        var n = Number(value);
        if (!isFinite(n) || n <= 0) {
            return '0 秒';
        }
        if (n >= 86400) {
            return parseFloat((n / 86400).toFixed(1)) + ' 天';
        }
        if (n >= 3600) {
            return parseFloat((n / 3600).toFixed(1)) + ' 小时';
        }
        if (n >= 60) {
            return parseFloat((n / 60).toFixed(1)) + ' 分钟';
        }
        return Math.round(n) + ' 秒';
    }

    function chartCount(value) {
        var n = Number(value);
        if (!isFinite(n)) {
            n = 0;
        }
        return Math.round(n).toLocaleString('zh-CN');
    }

    function params(extra) {
        var result = { start: state.start, end: state.end, limit: TABLE_LIMIT };
        if (extra) {
            for (var key in extra) {
                if (Object.prototype.hasOwnProperty.call(extra, key)) {
                    result[key] = extra[key];
                }
            }
        }
        return result;
    }

    function parseResponse(text) {
        var json;
        try {
            json = JSON.parse(text);
        } catch (error) {
            throw new Error('响应不是合法 JSON');
        }
        if (json && json.success === true) {
            return json.data;
        }
        if (json && json.code === 0) {
            return json.data;
        }
        throw new Error((json && (json.msg || json.message)) || '接口返回错误');
    }

    function send(url, data) {
        if (typeof window.fetch === 'function') {
            return window.fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            }).then(function (response) {
                if (!response.ok) {
                    throw new Error('HTTP ' + response.status);
                }
                return response.text();
            }).then(parseResponse);
        }
        return new Promise(function (resolve, reject) {
            var xhr = new XMLHttpRequest();
            xhr.open('POST', url, true);
            xhr.setRequestHeader('Content-Type', 'application/json');
            xhr.onreadystatechange = function () {
                if (xhr.readyState !== 4) {
                    return;
                }
                if (xhr.status < 200 || xhr.status >= 300) {
                    reject(new Error('HTTP ' + xhr.status));
                    return;
                }
                resolve(xhr.responseText);
            };
            xhr.onerror = function () {
                reject(new Error('network error'));
            };
            xhr.send(JSON.stringify(data));
        }).then(parseResponse);
    }

    function request(name, data) {
        var payload = {
            app_args: {
                name: name + '@' + APP_ID,
                options: {}
            },
            opr: 'default',
            filter: {
                date: {
                    start: toDash(state.start),
                    end: toDash(state.end)
                }
            },
            query_id: uid(),
            app_id: APP_ID
        };
        for (var key in data) {
            if (Object.prototype.hasOwnProperty.call(data, key) &&
                data[key] !== undefined &&
                key !== 'start' &&
                key !== 'end') {
                payload[key] = data[key];
            }
        }
        var url = LAUNCH_URL + '?s=' + encodeURIComponent(TOKEN);
        return send(url, payload).catch(function (error) {
            if (error && error.name === 'TypeError') {
                throw new Error('接口请求失败，请确认页面由平台打开（token 缺失）');
            }
            throw error;
        });
    }

    function raf(callback) {
        if (typeof window.requestAnimationFrame === 'function') {
            window.requestAnimationFrame(callback);
        } else {
            window.setTimeout(callback, 16);
        }
    }

    function section(title, hint) {
        var node = el('div', 'section');
        node.id = nextDomId('section-' + state.active);
        var head = el('div', 'section-head');
        head.id = node.id + '-head';
        head.appendChild(el('h2', '', title));
        if (hint) {
            head.appendChild(el('span', 'hint', hint));
        }
        node.appendChild(head);
        var body = el('div', 'section-body');
        body.id = node.id + '-body';
        var content = el('div', 'section-content');
        content.id = node.id + '-content';
        body.appendChild(content);
        node.appendChild(body);
        return { node: node, body: content, id: node.id };
    }

    function tableRaw(column, row) {
        return typeof column.value === 'function' ? column.value(row) : row[column.key];
    }

    function tableRawString(column, row) {
        var raw = tableRaw(column, row);
        return raw === undefined || raw === null ? '' : String(raw);
    }

    function tableCellText(column, row) {
        var raw = tableRaw(column, row);
        if (column.format) {
            return column.format(raw, row);
        }
        if (raw === undefined || raw === null || raw === '') {
            return '-';
        }
        return String(raw);
    }

    function tableNumber(value) {
        if (value === undefined || value === null || value === '') {
            return null;
        }
        var number = Number(value);
        return isFinite(number) ? number : null;
    }

    function tableTextCompare(a, b) {
        var left = String(a === undefined || a === null ? '' : a);
        var right = String(b === undefined || b === null ? '' : b);
        try {
            return left.localeCompare(right, 'zh-CN', { numeric: true, sensitivity: 'base' });
        } catch (error) {
            left = left.toLowerCase();
            right = right.toLowerCase();
            if (left < right) {
                return -1;
            }
            if (left > right) {
                return 1;
            }
            return 0;
        }
    }

    function tablePageWindow(page, totalPages) {
        if (totalPages <= 5) {
            var all = [];
            for (var i = 1; i <= totalPages; i++) {
                all.push(i);
            }
            return all;
        }
        var start;
        var end;
        if (page <= 2) {
            start = 1;
            end = 5;
        } else if (page >= totalPages - 1) {
            start = totalPages - 4;
            end = totalPages;
        } else {
            start = page - 2;
            end = page + 2;
        }
        var pages = [];
        for (var n = start; n <= end; n++) {
            pages.push(n);
        }
        return pages;
    }

    function stopTableEvent(event) {
        event = event || window.event;
        if (event.stopPropagation) {
            event.stopPropagation();
        }
    }

    function csvEscape(value) {
        var text = value === undefined || value === null ? '' : String(value);
        return '"' + text.replace(/"/g, '""') + '"';
    }

    function downloadCsv(filename, columns, rows) {
        var lines = [];
        var header = [];
        for (var h = 0; h < columns.length; h++) {
            header.push(csvEscape(columns[h].label || columns[h].key));
        }
        lines.push(header.join(','));
        for (var r = 0; r < rows.length; r++) {
            var cells = [];
            for (var c = 0; c < columns.length; c++) {
                cells.push(csvEscape(tableCellText(columns[c], rows[r])));
            }
            lines.push(cells.join(','));
        }
        var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = filename || ('cus_insight_' + toApiDate(state.start) + '_' + toApiDate(state.end) + '.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(function () {
            URL.revokeObjectURL(url);
        }, 1000);
    }

    function renderTable(container, columns, rows, options) {
        columns = columns || [];
        rows = rows || [];
        options = options || {};

        var pageSize = options.pageSize || 10;
        var sortKey = options.defaultSortKey || (columns[0] ? columns[0].key : '');
        var sortDir = options.defaultSortDir === 'desc' ? 'desc' : 'asc';
        var page = 1;
        var openKey = null;
        var draft = null;
        var filters = {};

        for (var f = 0; f < columns.length; f++) {
            filters[columns[f].key] = [];
        }

        function findColumn(key) {
            for (var i = 0; i < columns.length; i++) {
                if (columns[i].key === key) {
                    return columns[i];
                }
            }
            return null;
        }

        function hasFilter(key) {
            return filters[key] && filters[key].length > 0;
        }

        function filteredRows(ignoreKey) {
            var result = [];
            for (var r = 0; r < rows.length; r++) {
                var row = rows[r];
                var keep = true;
                for (var c = 0; c < columns.length; c++) {
                    var column = columns[c];
                    var selected = filters[column.key];
                    if (column.key !== ignoreKey && selected && selected.length > 0) {
                        if (selected.indexOf(tableRawString(column, row)) === -1) {
                            keep = false;
                            break;
                        }
                    }
                }
                if (keep) {
                    result.push(row);
                }
            }
            return result;
        }

        function sortedRows(list) {
            var decorated = [];
            for (var i = 0; i < list.length; i++) {
                decorated.push({ row: list[i], index: i });
            }
            var column = findColumn(sortKey);
            decorated.sort(function (a, b) {
                var result = 0;
                if (column) {
                    var left = tableRaw(column, a.row);
                    var right = tableRaw(column, b.row);
                    var leftNumber = tableNumber(left);
                    var rightNumber = tableNumber(right);
                    if (leftNumber !== null && rightNumber !== null) {
                        if (leftNumber < rightNumber) {
                            result = -1;
                        } else if (leftNumber > rightNumber) {
                            result = 1;
                        }
                    } else {
                        result = tableTextCompare(left, right);
                    }
                }
                if (result === 0) {
                    return a.index - b.index;
                }
                return sortDir === 'asc' ? result : -result;
            });
            var output = [];
            for (var d = 0; d < decorated.length; d++) {
                output.push(decorated[d].row);
            }
            return output;
        }

        function tableOptions(key) {
            var column = findColumn(key);
            var list = filteredRows(key);
            var seen = {};
            var opts = [];
            for (var i = 0; i < list.length; i++) {
                var value = tableRawString(column, list[i]);
                if (!Object.prototype.hasOwnProperty.call(seen, value)) {
                    seen[value] = true;
                    opts.push({ value: value, label: tableCellText(column, list[i]) });
                }
            }
            opts.sort(function (a, b) {
                var left = tableNumber(a.value);
                var right = tableNumber(b.value);
                if (column.num && left !== null && right !== null) {
                    return left - right;
                }
                return tableTextCompare(a.label, b.label);
            });
            return opts;
        }

        function optionCounts(key) {
            var column = findColumn(key);
            var list = filteredRows(key);
            var counts = {};
            for (var i = 0; i < list.length; i++) {
                var value = tableRawString(column, list[i]);
                counts[value] = (counts[value] || 0) + 1;
            }
            return counts;
        }

        function pageCount() {
            return Math.max(1, Math.ceil(filteredRows().length / pageSize));
        }

        function changePage(value) {
            page = Math.min(Math.max(1, value), pageCount());
            openKey = null;
            draft = null;
            render();
        }

        function toggleSort(key) {
            if (sortKey === key) {
                sortDir = sortDir === 'asc' ? 'desc' : 'asc';
            } else {
                sortKey = key;
                sortDir = 'asc';
            }
            render();
        }

        function toggleFilter(key) {
            if (openKey === key) {
                openKey = null;
                draft = null;
            } else {
                openKey = key;
                draft = (filters[key] || []).slice();
            }
            render();
        }

        function setDraft(action) {
            if (!openKey) {
                return;
            }
            var opts = tableOptions(openKey);
            var values = [];
            for (var i = 0; i < opts.length; i++) {
                values.push(opts[i].value);
            }
            if (action === 'all') {
                draft = values;
            } else if (action === 'inverse') {
                var inverse = [];
                for (var v = 0; v < values.length; v++) {
                    if (draft.indexOf(values[v]) === -1) {
                        inverse.push(values[v]);
                    }
                }
                draft = inverse;
            } else if (action === 'duplicates' || action === 'unique') {
                var counts = optionCounts(openKey);
                var picked = [];
                for (var p = 0; p < values.length; p++) {
                    var count = counts[values[p]] || 0;
                    if ((action === 'duplicates' && count > 1) ||
                        (action === 'unique' && count === 1)) {
                        picked.push(values[p]);
                    }
                }
                draft = picked;
            }
            render();
        }

        function selectDraft(value, checked) {
            if (!draft) {
                draft = [];
            }
            var index = draft.indexOf(value);
            if (checked && index === -1) {
                draft.push(value);
            } else if (!checked && index !== -1) {
                draft.splice(index, 1);
            }
        }

        function applyDraft() {
            if (!openKey) {
                return;
            }
            filters[openKey] = draft ? draft.slice() : [];
            openKey = null;
            draft = null;
            var last = pageCount();
            if (page > last) {
                page = last;
            }
            render();
        }

        function clearDraft() {
            draft = [];
            render();
        }

        function sortFromPanel(direction) {
            if (!openKey) {
                return;
            }
            sortKey = openKey;
            sortDir = direction;
            render();
        }

        function buildFilterPanel(column) {
            var panel = el('div', 'filter-panel');
            panel.onclick = stopTableEvent;

            var head = el('div', 'filter-panel-head');
            head.appendChild(el('span', 'filter-title', column.label + ' 筛选'));
            panel.appendChild(head);

            var sortActions = el('div', 'filter-sort');
            var asc = el('button', 'filter-link' + (sortKey === column.key && sortDir === 'asc' ? ' active' : ''), '升序');
            asc.type = 'button';
            asc.onclick = function () {
                sortFromPanel('asc');
            };
            var desc = el('button', 'filter-link' + (sortKey === column.key && sortDir === 'desc' ? ' active' : ''), '降序');
            desc.type = 'button';
            desc.onclick = function () {
                sortFromPanel('desc');
            };
            sortActions.appendChild(asc);
            sortActions.appendChild(desc);
            panel.appendChild(sortActions);

            var tools = el('div', 'filter-tools');
            var toolActions = [
                ['all', '全选'],
                ['inverse', '反选'],
                ['duplicates', '重复项'],
                ['unique', '唯一项']
            ];
            for (var t = 0; t < toolActions.length; t++) {
                (function (action, label) {
                    var button = el('button', 'filter-link', label);
                    button.type = 'button';
                    button.onclick = function () {
                        setDraft(action);
                    };
                    tools.appendChild(button);
                })(toolActions[t][0], toolActions[t][1]);
            }
            panel.appendChild(tools);

            var list = el('div', 'filter-list');
            var opts = tableOptions(column.key);
            if (opts.length === 0) {
                list.appendChild(el('div', 'filter-empty', '暂无可选项'));
            } else {
                for (var o = 0; o < opts.length; o++) {
                    (function (item) {
                        var label = el('label', 'filter-option');
                        var input = document.createElement('input');
                        input.type = 'checkbox';
                        input.checked = draft.indexOf(item.value) !== -1;
                        input.onchange = function () {
                            selectDraft(item.value, input.checked);
                        };
                        label.appendChild(input);
                        label.appendChild(el('span', '', item.label));
                        list.appendChild(label);
                    })(opts[o]);
                }
            }
            panel.appendChild(list);

            var foot = el('div', 'filter-foot');
            var apply = el('button', 'btn-primary filter-apply', '应用');
            apply.type = 'button';
            apply.onclick = applyDraft;
            var clearButton = el('button', 'filter-clear', '清空');
            clearButton.type = 'button';
            clearButton.onclick = clearDraft;
            foot.appendChild(apply);
            foot.appendChild(clearButton);
            panel.appendChild(foot);

            return panel;
        }

        if (!container.id) {
            container.id = nextDomId('table-' + state.active);
        }

        function render() {
            var filtered = sortedRows(filteredRows());
            var total = filtered.length;
            var totalPages = Math.max(1, Math.ceil(total / pageSize));
            if (page > totalPages) {
                page = totalPages;
            }
            if (page < 1) {
                page = 1;
            }
            var start = (page - 1) * pageSize;
            var visible = filtered.slice(start, start + pageSize);

            clear(container);
            var table = el('table', 'data');
            table.id = container.id + '-data';
            var thead = el('thead');
            var headRow = el('tr');

            for (var c = 0; c < columns.length; c++) {
                (function (column) {
                    var th = el('th');
                    var wrap = el('div', 'th-wrap');
                    var area = el('div', 'sort-area');
                    area.appendChild(el('span', 'sort-label', column.label));
                    if (sortKey === column.key) {
                        area.appendChild(el('span', 'sort-icon', sortDir === 'asc' ? '↑' : '↓'));
                    }
                    wrap.appendChild(area);

                    var button = el('button', 'filter-btn' + (hasFilter(column.key) ? ' active' : ''), hasFilter(column.key) ? '已筛选' : '筛选');
                    button.type = 'button';
                    button.onclick = function (event) {
                        stopTableEvent(event);
                        toggleFilter(column.key);
                    };
                    wrap.appendChild(button);

                    if (openKey === column.key) {
                        wrap.appendChild(buildFilterPanel(column));
                    }

                    th.appendChild(wrap);
                    th.onclick = function () {
                        toggleSort(column.key);
                    };
                    headRow.appendChild(th);
                })(columns[c]);
            }

            thead.appendChild(headRow);
            table.appendChild(thead);

            var tbody = el('tbody');
            if (visible.length === 0) {
                var emptyRow = el('tr');
                var emptyCell = el('td', 'table-empty');
                emptyCell.colSpan = columns.length;
                emptyCell.appendChild(el('div', 'empty', '暂无符合条件的数据'));
                emptyRow.appendChild(emptyCell);
                tbody.appendChild(emptyRow);
            } else {
                for (var r = 0; r < visible.length; r++) {
                    var row = visible[r];
                    var tr = el('tr');
                    for (var col = 0; col < columns.length; col++) {
                        var column = columns[col];
                        var cell = el('td', column.num ? 'num' : '');
                        var text = tableCellText(column, row);
                        var href = typeof column.link === 'function' ? column.link(row) : '';
                        if (typeof column.onClick === 'function') {
                            var action = el('button', 'cell-link', text);
                            action.type = 'button';
                            action.onclick = (function (item, handler) {
                                return function (event) {
                                    stopTableEvent(event);
                                    handler(item);
                                };
                            })(row, column.onClick);
                            cell.appendChild(action);
                        } else if (href && /^https?:\/\//i.test(href)) {
                            var anchor = el('a', '', text);
                            anchor.href = href;
                            anchor.target = '_blank';
                            anchor.rel = 'noopener noreferrer';
                            cell.appendChild(anchor);
                        } else {
                            cell.textContent = text;
                        }
                        tr.appendChild(cell);
                    }
                    tbody.appendChild(tr);
                }
            }
            table.appendChild(tbody);
            var tableScroll = el('div', 'table-scroll');
            tableScroll.appendChild(table);
            container.appendChild(tableScroll);

            var footer = el('div', 'table-footer');
            footer.id = container.id + '-footer';
            footer.appendChild(el('div', 'table-total', '共 ' + total + ' 条'));

            var exportButton = el('button', 'btn-ghost table-export', '导出 CSV');
            exportButton.type = 'button';
            exportButton.onclick = function () {
                var fileName = options.exportName ||
                    (state.active + '_' + toApiDate(state.start) + '_' + toApiDate(state.end) + '.csv');
                downloadCsv(fileName, columns, filtered);
            };
            footer.appendChild(exportButton);

            var sizeBox = el('label', 'page-size');
            sizeBox.appendChild(el('span', '', '每页'));
            var sizeSelect = document.createElement('select');
            var sizes = [10, 20, 50, 100];
            for (var s = 0; s < sizes.length; s++) {
                var option = document.createElement('option');
                option.value = String(sizes[s]);
                option.textContent = sizes[s] + ' 条/页';
                if (sizes[s] === pageSize) {
                    option.selected = true;
                }
                sizeSelect.appendChild(option);
            }
            sizeSelect.onchange = function () {
                pageSize = parseInt(sizeSelect.value, 10) || 10;
                page = 1;
                openKey = null;
                draft = null;
                render();
            };
            sizeBox.appendChild(sizeSelect);
            footer.appendChild(sizeBox);

            var pager = el('div', 'pager');
            var prev = el('button', 'page-arrow', '‹');
            prev.type = 'button';
            prev.title = '上一页';
            prev.disabled = page <= 1;
            prev.onclick = function () {
                changePage(page - 1);
            };
            pager.appendChild(prev);

            function appendPage(number) {
                var button = el('button', 'page-number' + (number === page ? ' active' : ''), number);
                button.type = 'button';
                button.onclick = function () {
                    changePage(number);
                };
                pager.appendChild(button);
            }

            function appendEllipsis() {
                pager.appendChild(el('span', 'page-ellipsis', '...'));
            }

            var windowPages = tablePageWindow(page, totalPages);
            if (windowPages[0] > 1) {
                appendPage(1);
                if (windowPages[0] > 2) {
                    appendEllipsis();
                }
            }
            for (var w = 0; w < windowPages.length; w++) {
                appendPage(windowPages[w]);
            }
            var windowLast = windowPages[windowPages.length - 1];
            if (windowLast < totalPages) {
                if (windowLast < totalPages - 1) {
                    appendEllipsis();
                }
                appendPage(totalPages);
            }

            var next = el('button', 'page-arrow', '›');
            next.type = 'button';
            next.title = '下一页';
            next.disabled = page >= totalPages;
            next.onclick = function () {
                changePage(page + 1);
            };
            pager.appendChild(next);
            footer.appendChild(pager);

            container.appendChild(footer);
        }

        document.addEventListener('click', function (event) {
            if (!container.parentNode || !openKey) {
                return;
            }
            var target = event.target;
            while (target) {
                if (target === container) {
                    return;
                }
                target = target.parentNode;
            }
            openKey = null;
            draft = null;
            render();
        });

        render();
    }

    function renderChart(container, type, payload, options) {
        var wrap = el('div', 'chart-wrap');
        wrap.id = nextDomId('chart-' + state.active);
        var canvas = document.createElement('canvas');
        canvas.id = wrap.id + '-canvas';
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', type === 'bar' ? '柱状图，鼠标悬停可查看数值' : '折线图，鼠标悬停可查看数值');
        wrap.appendChild(canvas);
        container.appendChild(wrap);
        raf(function () {
            if (!canvas.isConnected) {
                return;
            }
            if (type === 'bar') {
                window.BadashChart.bar(canvas, payload, options);
            } else {
                window.BadashChart.line(canvas, payload.labels, payload.series, options);
            }
        });
    }

    function chips(container, items, current, onSelect) {
        if (!container.id) {
            container.id = nextDomId('chips-' + state.active);
        }
        clear(container);
        for (var i = 0; i < items.length; i++) {
            var chip = el('button', 'chip' + (items[i][0] === current ? ' active' : ''), items[i][1]);
            chip.type = 'button';
            chip.id = container.id + '-item-' + i;
            chip.setAttribute('data-value', items[i][0]);
            chip.onclick = (function (value) {
                return function () {
                    onSelect(value);
                };
            })(items[i][0]);
            container.appendChild(chip);
        }
    }

    function mergeParams(extra, filters) {
        var result = params(extra);
        if (filters) {
            for (var key in filters) {
                if (Object.prototype.hasOwnProperty.call(filters, key) &&
                    filters[key] !== undefined && filters[key] !== null && filters[key] !== '') {
                    result[key] = filters[key];
                }
            }
        }
        return result;
    }

    function buildFilterBar(container, fields, stateObj, onChange) {
        clear(container);
        if (!fields || fields.length === 0) {
            return;
        }
        var bar = el('div', 'filter-bar');
        for (var i = 0; i < fields.length; i++) {
            (function (field) {
                var label = el('label', 'filter-field');
                label.appendChild(el('span', '', field.label));
                if (field.type === 'select') {
                    var select = document.createElement('select');
                    var options = field.options || [['', '全部']];
                    for (var o = 0; o < options.length; o++) {
                        var option = document.createElement('option');
                        option.value = options[o][0];
                        option.textContent = options[o][1];
                        select.appendChild(option);
                    }
                    select.value = stateObj[field.key] || '';
                    select.onchange = function () {
                        stateObj[field.key] = select.value;
                        onChange();
                    };
                    label.appendChild(select);
                } else {
                    var input = document.createElement('input');
                    input.type = 'text';
                    input.placeholder = field.placeholder || '';
                    input.value = stateObj[field.key] || '';
                    input.onchange = function () {
                        stateObj[field.key] = input.value.trim();
                        onChange();
                    };
                    input.onkeydown = function (event) {
                        event = event || window.event;
                        if (event.key === 'Enter') {
                            input.blur();
                        }
                    };
                    label.appendChild(input);
                }
                bar.appendChild(label);
            })(fields[i]);
        }
        var reset = el('button', 'btn-ghost filter-reset', '重置');
        reset.type = 'button';
        reset.onclick = function () {
            for (var key in stateObj) {
                if (Object.prototype.hasOwnProperty.call(stateObj, key)) {
                    stateObj[key] = '';
                }
            }
            onChange();
        };
        bar.appendChild(reset);
        container.appendChild(bar);
    }

    function formatDayLabel(value) {
        var text = String(value || '');
        if (text.length === 8) {
            return text.slice(4, 6) + '-' + text.slice(6, 8);
        }
        return text;
    }

    function renderDailyChart(container, rows, name, formatValue) {
        var list = rows || [];
        renderChart(container, 'line', {
            labels: list.map(function (row) {
                return formatDayLabel(row.date);
            }),
            series: [
                {
                    name: name || '数量',
                    data: list.map(function (row) { return Number(row.value) || 0; })
                }
            ]
        }, { formatValue: formatValue || chartCount });
    }

    function rankPage(root, cfg) {
        var s = section(cfg.title, cfg.hint);
        var toolbar = el('div', 'toolbar');
        var chipHost = el('div', 'toolbar-chips');
        var filterHost = el('div', 'filter-host');
        toolbar.appendChild(chipHost);
        toolbar.appendChild(filterHost);
        s.body.appendChild(toolbar);
        var body = el('div');
        s.body.appendChild(body);
        root.appendChild(s.node);

        var trendSection = null;
        if (cfg.trend) {
            trendSection = section(cfg.trend.title, cfg.trend.hint);
            trendSection.body.appendChild(el('div', 'loading', '加载中...'));
            root.appendChild(trendSection.node);
        }

        var chipState = {};
        var chipsList = cfg.chips || [];
        for (var ci = 0; ci < chipsList.length; ci++) {
            var def = chipsList[ci];
            if (def.default !== undefined) {
                chipState[def.key] = def.default;
            } else if (def.items && def.items.length > 0) {
                chipState[def.key] = def.items[0][0];
            }
        }
        var filterState = {};
        var seq = 0;

        function render() {
            var current = ++seq;
            clear(chipHost);
            for (var c = 0; c < chipsList.length; c++) {
                (function (chipDef) {
                    var bar = el('div', 'chips');
                    chips(bar, chipDef.items, chipState[chipDef.key], function (value) {
                        chipState[chipDef.key] = value;
                        if (chipDef.onChange) {
                            chipDef.onChange(value, chipState, filterState);
                        }
                        render();
                    });
                    chipHost.appendChild(bar);
                })(chipsList[c]);
            }
            var fieldDefs = typeof cfg.fields === 'function' ? cfg.fields(chipState) : (cfg.fields || []);
            buildFilterBar(filterHost, fieldDefs, filterState, render);

            clear(body);
            body.appendChild(el('div', 'loading', '加载中...'));
            var extra = cfg.params ? cfg.params(chipState, filterState) : chipState;
            var merged = mergeParams(extra, filterState);
            request(cfg.apiName, merged).then(function (data) {
                if (current !== seq) {
                    return;
                }
                clear(body);
                var rows = data.rows || [];
                var chartValue = typeof cfg.chartValue === 'function' ? cfg.chartValue(chipState) : cfg.chartValue;
                if (chartValue) {
                    var chartLabel = typeof cfg.chartLabel === 'function' ? cfg.chartLabel(chipState) : cfg.chartLabel;
                    var chartRows = rows.slice(0, 10).map(function (row) {
                        var label = row[chartLabel || 'key'];
                        if (label === undefined || label === null || label === '') {
                            label = row.name || row.user_name || row.title || row.key || '';
                        }
                        if (typeof cfg.chartLabelFormat === 'function') {
                            label = cfg.chartLabelFormat(label, chipState, row);
                        }
                        return { label: String(label), value: row[chartValue] };
                    });
                    renderChart(body, 'bar', chartRows, { formatValue: cfg.chartFormat || chartCount });
                }
                if (cfg.beforeTable) {
                    cfg.beforeTable(body, data, chipState);
                }
                var columns = typeof cfg.columns === 'function' ? cfg.columns(data, chipState) : cfg.columns;
                var holder = el('div');
                var defaultSort = cfg.sortKey || chartValue || (columns[0] && columns[0].key);
                renderTable(holder, columns, rows, {
                    defaultSortKey: defaultSort,
                    defaultSortDir: cfg.sortDir || 'desc',
                    exportName: cfg.exportName
                });
                body.appendChild(holder);
                if (cfg.trend) {
                    var trendExtra = cfg.trend.params ? cfg.trend.params(chipState, filterState) : {};
                    request(cfg.trend.apiName, mergeParams(trendExtra, filterState)).then(function (trendData) {
                        if (current !== seq) {
                            return;
                        }
                        clear(trendSection.body);
                        var trendRows = trendData.rows || [];
                        if (trendRows.length === 0) {
                            trendSection.body.appendChild(el('div', 'empty', '暂无趋势数据'));
                            return;
                        }
                        renderDailyChart(trendSection.body, trendRows, cfg.trend.name || '数量', cfg.trend.format || chartCount);
                    }).catch(function (trendError) {
                        if (current !== seq) {
                            return;
                        }
                        clear(trendSection.body);
                        trendSection.body.appendChild(el('div', 'empty', trendError.message));
                    });
                }
            }).catch(function (error) {
                if (current !== seq) {
                    return;
                }
                clear(body);
                body.appendChild(el('div', 'empty', error.message));
            });
        }
        render();
    }

    function openDrilldown(root, options) {
        options = options || {};
        if (!root) {
            return null;
        }
        var previous = root.querySelector('.drilldown-view');
        if (previous && previous.parentNode) {
            previous.parentNode.removeChild(previous);
        }
        var previousScroll = window.pageYOffset || document.documentElement.scrollTop || 0;
        var hidden = [];
        for (var i = 0; i < root.children.length; i++) {
            var child = root.children[i];
            if (child.className && String(child.className).indexOf('drilldown-view') !== -1) {
                continue;
            }
            hidden.push({ node: child, display: child.style.display });
            child.style.display = 'none';
        }
        var shell = el('div', 'drilldown-view');
        shell.id = nextDomId('drilldown-' + state.active);
        var head = el('div', 'drilldown-head');
        var titleBox = el('div', 'drilldown-title');
        titleBox.appendChild(el('span', 'eyebrow', '二级详情'));
        titleBox.appendChild(el('h1', '', options.title || '详情'));
        if (options.subtitle) {
            titleBox.appendChild(el('p', '', options.subtitle));
        }
        var back = el('button', 'btn-ghost drill-back', '← 返回');
        back.type = 'button';
        head.appendChild(titleBox);
        head.appendChild(back);
        var body = el('div', 'drilldown-body');
        shell.appendChild(head);
        shell.appendChild(body);
        root.appendChild(shell);
        window.scrollTo(0, 0);

        function close() {
            if (shell.parentNode) {
                shell.parentNode.removeChild(shell);
            }
            for (var h = 0; h < hidden.length; h++) {
                hidden[h].node.style.display = hidden[h].display;
            }
            window.scrollTo(0, previousScroll);
        }
        back.onclick = close;
        var loading = el('div', 'loading', '加载中...');
        body.appendChild(loading);
        var result = options.load ? options.load(body) : null;
        if (result && typeof result.then === 'function') {
            result.then(function () {
                if (loading.parentNode) {
                    loading.parentNode.removeChild(loading);
                }
            }).catch(function (error) {
                clear(body);
                body.appendChild(el('div', 'empty', error.message || '详情加载失败'));
            });
        } else if (loading.parentNode) {
            loading.parentNode.removeChild(loading);
        }
        return { node: shell, close: close };
    }

    function drilldownSection(body, title, hint, columns, rows, options) {
        var s = section(title, hint);
        body.appendChild(s.node);
        if (!rows || rows.length === 0) {
            s.body.appendChild(el('div', 'empty', '暂无数据'));
        } else {
            var holder = el('div');
            renderTable(holder, columns, rows, options || {});
            s.body.appendChild(holder);
        }
        return s;
    }

    function drilldownCards(body, items) {
        var cards = el('div', 'cards detail-cards');
        for (var i = 0; i < items.length; i++) {
            addCard(cards, items[i].label, items[i].value, items[i].sub, items[i].tone, items[i].icon);
        }
        body.appendChild(cards);
    }

    function openShareDetail(root, row) {
        openDrilldown(root, {
            title: '共享接入详情',
            subtitle: (row.user_name || row.key) + ' · ' + (row.key || ''),
            load: function (body) {
                clear(body);
                drilldownCards(body, [
                    { label: '最大共享终端数', value: num(row.shared_cnt), sub: '同一终端共享数最大值', tone: 'rose', icon: 'share' },
                    { label: '共享终端记录', value: num(row.terminal_cnt), sub: '该用户全部终端明细', tone: 'blue', icon: 'device' },
                    { label: '涉及位置', value: num(row.site_cnt), sub: '按位置去重', tone: 'teal', icon: 'globe' }
                ]);
                drilldownSection(
                    body,
                    '全部共享终端',
                    '展示该用户所有共享终端，而不是只展示排行中的一条',
                    [
                        { key: 'ip', label: 'IP 地址' },
                        { key: 'terminal', label: '终端编码' },
                        { key: 'terminal_label', label: '终端类型' },
                        { key: 'site', label: '位置' },
                        { key: 'shared_cnt', label: '共享终端数', num: true, format: num }
                    ],
                    row.terminals || [],
                    { defaultSortKey: 'shared_cnt', defaultSortDir: 'desc', exportName: 'share_detail.csv' }
                );
            }
        });
    }

    function openUserActiveDetail(root, row) {
        openDrilldown(root, {
            title: '用户活跃详情',
            subtitle: (row.user_name || row.key) + ' · ' + (row.key || ''),
            load: function (body) {
                clear(body);
                drilldownCards(body, [
                    { label: '活跃天数', value: num(row.days), sub: '当前时间范围内', tone: 'blue', icon: 'activity' },
                    { label: '终端数', value: num(row.terminal_cnt), sub: '该用户全部终端', tone: 'teal', icon: 'device' },
                    { label: '位置数', value: num(row.site_cnt), sub: '按位置去重', tone: 'violet', icon: 'globe' }
                ]);
                drilldownSection(
                    body,
                    '终端活跃明细',
                    '展示该用户的全部终端和每个终端的活跃天数',
                    [
                        { key: 'ip', label: 'IP 地址' },
                        { key: 'terminal', label: '终端编码' },
                        { key: 'terminal_label', label: '终端类型' },
                        { key: 'site', label: '位置' },
                        { key: 'days', label: '活跃天数', num: true, format: num }
                    ],
                    row.terminals || [],
                    { defaultSortKey: 'days', defaultSortDir: 'desc', exportName: 'user_active_detail.csv' }
                );
            }
        });
    }

    function openProfileDetail(root, row) {
        openDrilldown(root, {
            title: '人员画像详情',
            subtitle: (row.user_name || row.key) + ' · ' + (row.key || ''),
            load: function (body) {
                return request('app.risk.user_detail', { user: row.key }).then(function (data) {
                    clear(body);
                    drilldownCards(body, [
                        { label: '风险次数', value: num(data.risk_cnt), sub: '风险报表累计', tone: 'rose', icon: 'shield' },
                        { label: '行为次数', value: num(data.action_cnt), sub: '行为明细累计', tone: 'violet', icon: 'layers' },
                        { label: '访问次数', value: num(data.domain_cnt), sub: '域名访问累计', tone: 'blue', icon: 'globe' },
                        { label: '风险终端命中', value: num(data.risk_term_cnt), sub: '风险终端累计', tone: 'amber', icon: 'alert' }
                    ]);
                    drilldownSection(
                        body,
                        '风险信息',
                        '该用户命中的风险类别与风险内容',
                        [
                            { key: 'risk_type', label: '风险类别', format: annotationFormatter(annotateRiskType) },
                            { key: 'risk_content', label: '风险内容', format: annotationFormatter(annotateRiskContent) },
                            { key: 'cnt', label: '次数', num: true, format: num }
                        ],
                        data.risks || [],
                        { defaultSortKey: 'cnt', defaultSortDir: 'desc', exportName: 'profile_risks.csv' }
                    );
                    drilldownSection(
                        body,
                        '访问行为',
                        '该用户的行为类别与访问次数',
                        [
                            { key: 'key', label: '行为类别', format: annotationFormatter(annotateCategories) },
                            { key: 'cnt', label: '次数', num: true, format: num }
                        ],
                        data.actions || [],
                        { defaultSortKey: 'cnt', defaultSortDir: 'desc', exportName: 'profile_actions.csv' }
                    );
                    drilldownSection(
                        body,
                        '域名访问',
                        '该用户访问的域名、应用类型与具体应用',
                        [
                            { key: 'domain', label: '域名' },
                            { key: 'app_type', label: '应用类型', format: annotationFormatter(annotateAppTerm) },
                            { key: 'app_name', label: '具体应用', format: annotationFormatter(annotateAppTerm) },
                            { key: 'cnt', label: '访问次数', num: true, format: num },
                            { key: 'flux', label: '流量', num: true, format: bytes },
                            { key: 'seconds', label: '时长', num: true, format: duration }
                        ],
                        data.domains || [],
                        { defaultSortKey: 'flux', defaultSortDir: 'desc', exportName: 'profile_domains.csv' }
                    );
                    drilldownSection(
                        body,
                        '风险终端',
                        '该用户命中的终端风险与威胁名称',
                        [
                            { key: 'key', label: '威胁名称' },
                            { key: 'risk_type', label: '风险类型', format: annotationFormatter(annotateRiskType) },
                            { key: 'risk_level', label: '风险等级', format: annotationFormatter(annotateRiskLevel) },
                            { key: 'cnt', label: '次数', num: true, format: num }
                        ],
                        data.risk_terms || [],
                        { defaultSortKey: 'cnt', defaultSortDir: 'desc', exportName: 'profile_risk_terms.csv' }
                    );
                });
            }
        });
    }

    function addCard(container, label, value, sub, tone, icon) {
        if (!container.id) {
            container.id = nextDomId('cards-' + state.active);
        }
        var card = el('div', 'card' + (tone ? ' tone-' + tone : ''));
        card.id = container.id + '-item-' + (container.childNodes.length + 1);
        var iconBox = el('div', 'kpi-icon');
        iconBox.appendChild(iconNode(icon || 'activity'));
        card.appendChild(iconBox);
        var body = el('div', 'kpi-body');
        body.appendChild(el('div', 'label', label));
        body.appendChild(el('div', 'value', value));
        if (sub) {
            body.appendChild(el('div', 'sub', sub));
        }
        card.appendChild(body);
        container.appendChild(card);
    }

    function fail(root, message) {
        clear(root);
        root.appendChild(el('div', 'empty', message));
    }

    function loadOverview(root) {
        var summaryReq = request('app.overview.summary', params());
        var trendReq = request('app.trend.flux_trend', params({ period: '1hour' })).catch(function () {
            return { rows: [] };
        });
        return Promise.all([summaryReq, trendReq]).then(function (results) {
            var data = results[0];
            var trend = results[1] || {};
            var s = section('核心指标', toDash(data.start) + ' ~ ' + toDash(data.end));
            var cards = el('div', 'cards');
            addCard(cards, '总流量', bytes(data.flux), '上行 ' + bytes(data.up_flux) + ' · 下行 ' + bytes(data.down_flux), 'blue', 'activity');
            addCard(cards, '活跃用户', num(data.user_cnt), '覆盖全部组织组', 'teal', 'users');
            addCard(cards, '行为次数', num(data.event_cnt), '近 7 天累计事件', 'violet', 'layers');
            addCard(cards, '访问域名', num(data.domain_cnt), '独立域名数量', 'amber', 'globe');
            addCard(cards, '风险次数', num(data.risk_cnt), '涉及风险终端与行为', 'rose', 'shield');
            s.body.appendChild(cards);
            root.appendChild(s.node);

            var rows = trend.rows || [];
            if (rows.length > 0) {
                var chartSection = section('近 24 小时流速趋势', '按 1 小时粒度统计');
                renderChart(chartSection.body, 'line', {
                    labels: rows.map(function (row) {
                        return formatTrendLabel(row.time_slice, '1hour');
                    }),
                    series: [
                        {
                            name: '上行流量',
                            data: rows.map(function (row) { return Number(row.up_flux) || 0; })
                        },
                        {
                            name: '下行流量',
                            data: rows.map(function (row) { return Number(row.down_flux) || 0; })
                        }
                    ]
                }, { formatValue: chartBytes });
                root.appendChild(chartSection.node);
            }
        }).catch(function (error) {
            fail(root, error.message);
        });
    }

    function loadFlux(root) {
        rankPage(root, {
            title: '流量排行',
            hint: '按总流量降序展示，可按用户/组织组、周期与条件筛选',
            apiName: 'app.rank.top_flux',
            chips: [
                { key: 'dim', items: [['user', '按用户'], ['group', '按组']], default: 'user' },
                { key: 'period', items: PERIOD_DAY, default: '1day' }
            ],
            fields: function (chipState) {
                var list = chipState.dim === 'group'
                    ? [{ key: 'group', label: '组', placeholder: '组名 / 组织路径' }]
                    : [{ key: 'user', label: '用户', placeholder: '用户名 / 组织路径' }];
                return list.concat([
                    { key: 'site', label: '位置', placeholder: '位置关键字' },
                    { key: 'line', label: '线路', placeholder: '线路' },
                    { key: 'app', label: '应用', placeholder: '应用路径关键字' },
                    { key: 'terminal', label: '终端编码', placeholder: '可选' },
                    { key: 'action', label: '动作', type: 'select', options: ACTION_OPTIONS }
                ]);
            },
            columns: function (data, chipState) {
                var cols = chipState.dim === 'group'
                    ? [{ key: 'key', label: '组标识' }, { key: 'name', label: '组名' }]
                    : [{ key: 'name', label: '用户' }, { key: 'key', label: '用户标识' }];
                return cols.concat([
                    { key: 'flux', label: '总流量', num: true, format: bytes },
                    { key: 'up_flux', label: '上行', num: true, format: bytes },
                    { key: 'down_flux', label: '下行', num: true, format: bytes },
                    { key: 'cnt', label: '次数', num: true, format: num }
                ]);
            },
            chartValue: 'flux',
            chartLabel: 'name',
            chartFormat: chartBytes,
            sortKey: 'flux',
            exportName: 'flux_rank.csv'
        });
    }

    function loadDuration(root) {
        rankPage(root, {
            title: '应用时长排行',
            hint: '按具体应用使用时长降序展示，已排除零流量的未识别应用记录（serv=/）',
            apiName: 'app.rank.top_duration',
            chips: [
                { key: 'period', items: PERIOD_DAY, default: '1day' }
            ],
            fields: [
                { key: 'user', label: '用户', placeholder: '用户名 / 组织路径' },
                { key: 'site', label: '位置', placeholder: '位置关键字' },
                { key: 'line', label: '线路', placeholder: '线路' },
                { key: 'app', label: '应用', placeholder: '应用大类' },
                { key: 'terminal', label: '终端编码', placeholder: '可选' }
            ],
            columns: [
                { key: 'user_name', label: '用户' },
                { key: 'serv_name', label: '应用', format: annotationFormatter(annotateAppTerm) },
                { key: 'seconds', label: '时长', num: true, format: duration },
                { key: 'flux', label: '流量', num: true, format: bytes },
                { key: 'up_flux', label: '上行', num: true, format: bytes },
                { key: 'down_flux', label: '下行', num: true, format: bytes }
            ],
            chartValue: 'seconds',
            chartLabel: 'user_name',
            chartFormat: chartDuration,
            sortKey: 'seconds',
            exportName: 'duration_rank.csv'
        });
    }

    function loadDurationSlice(root) {
        rankPage(root, {
            title: '应用时长分布',
            hint: '按具体应用汇总使用时长，已排除未识别应用记录（serv=/）',
            apiName: 'app.rank.duration_slice',
            fields: [
                { key: 'user', label: '用户', placeholder: '用户名 / 组织路径' },
                { key: 'site', label: '位置', placeholder: '位置关键字' },
                { key: 'line', label: '线路', placeholder: '线路' },
                { key: 'app', label: '应用', placeholder: '应用大类' },
                { key: 'terminal', label: '终端编码', placeholder: '可选' }
            ],
            columns: [
                { key: 'serv_name', label: '应用', format: annotationFormatter(annotateAppTerm) },
                { key: 'seconds', label: '应用时长', num: true, format: duration },
                { key: 'user_cnt', label: '使用用户数', num: true, format: num },
                { key: 'flux', label: '流量', num: true, format: bytes },
                { key: 'up_flux', label: '上行', num: true, format: bytes },
                { key: 'down_flux', label: '下行', num: true, format: bytes }
            ],
            chartValue: 'seconds',
            chartLabel: 'serv_name',
            chartLabelFormat: annotateAppTerm,
            chartFormat: chartDuration,
            sortKey: 'seconds',
            exportName: 'duration_distribution.csv'
        });
    }

    function trendModule(root, title, hint, apiName, periods, defaultPeriod, seriesBuilder, chartOptions) {
        var s = section(title, hint);
        var chipBar = el('div', 'chips');
        var body = el('div');
        s.body.appendChild(chipBar);
        s.body.appendChild(body);
        root.appendChild(s.node);

        var period = defaultPeriod;
        var seq = 0;
        function render() {
            var current = ++seq;
            chips(chipBar, periods, period, function (value) {
                period = value;
                render();
            });
            clear(body);
            body.appendChild(el('div', 'loading', '加载中...'));
            request(apiName, params({ period: period })).then(function (data) {
                if (current !== seq) {
                    return;
                }
                clear(body);
                var rows = data.rows || [];
                var labels = rows.map(function (row) {
                    return formatTrendLabel(row.time_slice, period);
                });
                renderChart(body, 'line', { labels: labels, series: seriesBuilder(rows) }, chartOptions);
            }).catch(function (error) {
                if (current !== seq) {
                    return;
                }
                clear(body);
                body.appendChild(el('div', 'empty', error.message));
            });
        }
        render();
    }

    function loadFluxTrend(root) {
        var s = section('流速趋势', '按用户 / 组织组 / 通道查看上下行流量随时间的变化');
        var toolbar = el('div', 'toolbar');
        var dimBar = el('div', 'chips');
        var periodBar = el('div', 'chips');
        var filterHost = el('div', 'filter-host');
        toolbar.appendChild(dimBar);
        toolbar.appendChild(periodBar);
        toolbar.appendChild(filterHost);
        var body = el('div');
        s.body.appendChild(toolbar);
        s.body.appendChild(body);
        root.appendChild(s.node);

        var dim = 'user';
        var period = '1hour';
        var filterState = {};
        var seq = 0;
        function render() {
            var current = ++seq;
            chips(dimBar, [['user', '按用户'], ['group', '按组'], ['channel', '按通道']], dim, function (value) {
                dim = value;
                if (dim === 'channel') {
                    period = '5min';
                } else if (period === '5min' && dim === 'group') {
                    period = '1hour';
                }
                render();
            });
            if (dim === 'channel') {
                chips(periodBar, [['5min', '5 分钟']], '5min', function () {});
            } else {
                chips(periodBar, PERIOD_TREND, period, function (value) {
                    period = value;
                    render();
                });
            }
            var fields = dim === 'channel'
                ? [{ key: 'channel', label: '通道', placeholder: '通道路径关键字' }, { key: 'line', label: '线路', placeholder: '线路' }]
                : (dim === 'group'
                    ? [{ key: 'group', label: '组', placeholder: '组名 / 组织路径' }, { key: 'site', label: '位置' }, { key: 'line', label: '线路' }, { key: 'app', label: '应用' }]
                    : [{ key: 'user', label: '用户', placeholder: '用户名 / 组织路径' }, { key: 'site', label: '位置' }, { key: 'line', label: '线路' }, { key: 'app', label: '应用' }]);
            buildFilterBar(filterHost, fields, filterState, render);
            clear(body);
            body.appendChild(el('div', 'loading', '加载中...'));
            var apiName = dim === 'channel' ? 'app.trend.channel_trend' : (dim === 'group' ? 'app.trend.group_flux_trend' : 'app.trend.flux_trend');
            var requestParams = dim === 'channel' ? mergeParams({}, filterState) : mergeParams({ period: period }, filterState);
            request(apiName, requestParams).then(function (data) {
                if (current !== seq) {
                    return;
                }
                clear(body);
                var rows = data.rows || [];
                var labelPeriod = dim === 'channel' ? '5min' : period;
                renderChart(body, 'line', {
                    labels: rows.map(function (row) {
                        return formatTrendLabel(row.time_slice, labelPeriod);
                    }),
                    series: [
                        {
                            name: '上行',
                            data: rows.map(function (row) { return Number(row.up_flux) || 0; })
                        },
                        {
                            name: '下行',
                            data: rows.map(function (row) { return Number(row.down_flux) || 0; })
                        }
                    ]
                }, { formatValue: chartBytes });
                if (dim === 'channel' && data.channels && data.channels.length > 0) {
                    var channelTitle = el('div', 'subsection-title', '通道流量排行');
                    body.appendChild(channelTitle);
                    renderChart(body, 'bar', data.channels.map(function (row) {
                        return { label: row.key || '未命名通道', value: row.flux };
                    }), { formatValue: chartBytes });
                    var holder = el('div');
                    renderTable(holder, [
                        { key: 'key', label: '通道名称' },
                        { key: 'flux', label: '总流量', num: true, format: bytes },
                        { key: 'up_flux', label: '上行', num: true, format: bytes },
                        { key: 'down_flux', label: '下行', num: true, format: bytes },
                        { key: 'total_users', label: '总用户数', num: true, format: num },
                        { key: 'active_users', label: '活跃用户数', num: true, format: num }
                    ], data.channels, {
                        defaultSortKey: 'flux',
                        defaultSortDir: 'desc',
                        exportName: 'channel_rank.csv'
                    });
                    body.appendChild(holder);
                }
            }).catch(function (error) {
                if (current !== seq) {
                    return;
                }
                clear(body);
                body.appendChild(el('div', 'empty', error.message));
            });
        }
        render();
    }

    function loadUserTrend(root) {
        trendModule(
            root,
            '接入用户趋势',
            '在线与登录用户数随时间变化',
            'app.trend.user_trend',
            [['5min', '5 分钟'], ['1hour', '1 小时'], ['4hour', '4 小时']],
            '1hour',
            function (rows) {
                return [
                    { name: '在线用户', data: rows.map(function (row) { return row.online_cnt; }) },
                    { name: '登录用户', data: rows.map(function (row) { return row.logon_cnt; }) }
                ];
            },
            { formatValue: chartCount }
        );
    }

    function loadDomain(root) {
        rankPage(root, {
            title: '域名访问排行',
            hint: '按访问流量降序展示，并反查域名所属应用类型与具体应用',
            apiName: 'app.domain.access_rank',
            chips: [
                { key: 'period', items: PERIOD_DAY, default: '1day' }
            ],
            fields: [
                { key: 'user', label: '用户', placeholder: '用户名 / 组织路径' },
                { key: 'site', label: '位置', placeholder: '位置关键字' },
                { key: 'line', label: '线路', placeholder: '线路' },
                { key: 'domain', label: '域名', placeholder: '域名关键字' }
            ],
            columns: [
                { key: 'key', label: '域名' },
                {
                    key: 'app_type_names',
                    label: '应用类型',
                    value: function (row) { return joinLabelList(row.app_type_names, '未识别'); }
                },
                {
                    key: 'app_names',
                    label: '具体应用',
                    value: function (row) { return joinLabelList(row.app_names, '未识别'); }
                },
                { key: 'flux', label: '总流量', num: true, format: bytes },
                { key: 'up_flux', label: '上行', num: true, format: bytes },
                { key: 'down_flux', label: '下行', num: true, format: bytes },
                { key: 'cnt', label: '访问次数', num: true, format: num },
                { key: 'seconds', label: '时长', num: true, format: duration },
                { key: 'user_cnt', label: '用户数', num: true, format: num }
            ],
            chartValue: 'flux',
            chartLabel: 'key',
            chartFormat: chartBytes,
            sortKey: 'flux',
            exportName: 'domain_rank.csv'
        });
        trendModule(
            root,
            '网站访问趋势',
            '按 1 小时 / 4 小时统计网站访问次数',
            'app.trend.web_access_trend',
            [['1hour', '1 小时'], ['4hour', '4 小时']],
            '1hour',
            function (rows) {
                return [
                    {
                        name: '访问次数',
                        data: rows.map(function (row) { return Number(row.cnt) || 0; })
                    }
                ];
            },
            { formatValue: chartCount }
        );
    }

    function loadHttp(root) {
        rankPage(root, {
            title: 'HTTP 协议分析',
            hint: '按协议类型或文件类型统计 HTTP 流量',
            apiName: 'app.domain.http_type',
            chips: [
                { key: 'group', items: [['httptype', '协议类型'], ['filetype', '文件类型']], default: 'httptype' },
                { key: 'period', items: PERIOD_DAY, default: '1day' }
            ],
            fields: [
                { key: 'user', label: '用户', placeholder: '用户名 / 组织路径' },
                { key: 'site', label: '位置', placeholder: '位置关键字' },
                { key: 'line', label: '线路', placeholder: '线路' },
                { key: 'httptype', label: '协议', placeholder: '如 HTTP-GET' },
                { key: 'filetype', label: '文件类型', placeholder: '如 文本文件' }
            ],
            columns: function (data, chipState) {
                var isHttpType = chipState.group !== 'filetype';
                return [
                    {
                        key: 'key',
                        label: isHttpType ? '协议' : '文件类型',
                        format: isHttpType ? annotationFormatter(annotateHttpType) : undefined
                    },
                    { key: 'flux', label: '总流量', num: true, format: bytes },
                    { key: 'up_flux', label: '上行', num: true, format: bytes },
                    { key: 'down_flux', label: '下行', num: true, format: bytes },
                    { key: 'user_cnt', label: '用户数', num: true, format: num }
                ];
            },
            chartValue: 'flux',
            chartLabel: 'key',
            chartLabelFormat: function (value, chipState) {
                return chipState.group === 'filetype' ? value : annotateHttpType(value);
            },
            chartFormat: chartBytes,
            sortKey: 'flux',
            exportName: 'http_type.csv'
        });
    }

    function simpleRankModule(root, title, hint, apiName, columns, chartValue, chartLabel) {
        var s = section(title, hint);
        root.appendChild(s.node);
        return request(apiName, params()).then(function (data) {
            var rows = data.rows || [];
            if (chartValue) {
                renderChart(s.body, 'bar', rows.slice(0, 10).map(function (row) {
                    return { label: row[chartLabel || 'key'] || row.key, value: row[chartValue] };
                }), { formatValue: chartCount });
            }
            var holder = el('div');
            renderTable(holder, columns, rows, chartValue ? { defaultSortKey: chartValue, defaultSortDir: 'desc' } : undefined);
            s.body.appendChild(holder);
        }).catch(function (error) {
            fail(root, error.message);
        });
    }

    function loadBehavior(root) {
        var filterSection = section('上网行为分析', '行为明细排行、行为趋势与行为汇总');
        var filterHost = el('div', 'filter-host');
        filterSection.body.appendChild(filterHost);
        root.appendChild(filterSection.node);
        var filterState = {};

        var detailSection = section('行为明细排行', '支持按行为类别、邮件类型、通讯工具、搜索关键字、外发方式、文件类型细分');
        var detailBar = el('div', 'chips');
        var detailPeriodBar = el('div', 'chips');
        var detailBody = el('div');
        detailSection.body.appendChild(detailBar);
        detailSection.body.appendChild(detailPeriodBar);
        detailSection.body.appendChild(detailBody);
        root.appendChild(detailSection.node);

        var trendSection = section('行为趋势', '按 1 小时 / 4 小时统计行为次数');
        var trendBar = el('div', 'chips');
        var trendBody = el('div');
        trendSection.body.appendChild(trendBar);
        trendSection.body.appendChild(trendBody);
        root.appendChild(trendSection.node);

        var summarySection = section('行为汇总', '按行为类别或用户汇总行为次数');
        var summaryBar = el('div', 'chips');
        var summaryPeriodBar = el('div', 'chips');
        var summaryBody = el('div');
        summarySection.body.appendChild(summaryBar);
        summarySection.body.appendChild(summaryPeriodBar);
        summarySection.body.appendChild(summaryBody);
        root.appendChild(summarySection.node);

        var detailDim = 'categories';
        var detailPeriod = '1day';
        var trendPeriod = '1hour';
        var summaryDim = 'categories';
        var summaryPeriod = '1day';
        var detailSeq = 0;
        var trendSeq = 0;
        var summarySeq = 0;

        var DIM_ITEMS = [
            ['categories', '行为类别'],
            ['emailtype', '邮件类型'],
            ['chatype', '通讯工具'],
            ['keyword', '搜索关键字'],
            ['sendtype', '外发方式'],
            ['filetype', '文件类型']
        ];
        var DIM_LABELS = {
            categories: '行为类别',
            emailtype: '邮件类型',
            chatype: '通讯工具',
            keyword: '搜索关键字',
            sendtype: '外发方式',
            filetype: '文件类型'
        };

        function renderDetail() {
            var current = ++detailSeq;
            chips(detailBar, DIM_ITEMS, detailDim, function (value) {
                detailDim = value;
                renderDetail();
            });
            chips(detailPeriodBar, PERIOD_DAY, detailPeriod, function (value) {
                detailPeriod = value;
                renderDetail();
            });
            clear(detailBody);
            detailBody.appendChild(el('div', 'loading', '加载中...'));
            request('app.behavior.action_rank', mergeParams({ dim: detailDim, period: detailPeriod }, filterState)).then(function (data) {
                if (current !== detailSeq) {
                    return;
                }
                clear(detailBody);
                var rows = data.rows || [];
                renderChart(detailBody, 'bar', rows.slice(0, 10).map(function (row) {
                    return { label: annotateByDim(row.key || '-', detailDim), value: row.cnt };
                }), { formatValue: chartCount });
                var holder = el('div');
                var columns = [{
                    key: 'key',
                    label: DIM_LABELS[detailDim] || '维度值',
                    format: annotationFormatter(function (value) {
                        return annotateByDim(value, detailDim);
                    })
                }];
                if (detailDim !== 'categories') {
                    columns.push({
                        key: 'categories',
                        label: '行为类别',
                        format: annotationFormatter(annotateCategories)
                    });
                }
                columns.push(
                    { key: 'cnt', label: '次数', num: true, format: num },
                    { key: 'user_cnt', label: '用户数', num: true, format: num }
                );
                renderTable(holder, columns, rows, {
                    defaultSortKey: 'cnt',
                    defaultSortDir: 'desc',
                    exportName: 'behavior_detail.csv'
                });
                detailBody.appendChild(holder);
            }).catch(function (error) {
                if (current !== detailSeq) {
                    return;
                }
                clear(detailBody);
                detailBody.appendChild(el('div', 'empty', error.message));
            });
        }

        function renderTrend() {
            var current = ++trendSeq;
            chips(trendBar, [['1hour', '1 小时'], ['4hour', '4 小时']], trendPeriod, function (value) {
                trendPeriod = value;
                renderTrend();
            });
            clear(trendBody);
            trendBody.appendChild(el('div', 'loading', '加载中...'));
            request('app.behavior.action_trend', mergeParams({ period: trendPeriod }, filterState)).then(function (data) {
                if (current !== trendSeq) {
                    return;
                }
                clear(trendBody);
                var rows = data.rows || [];
                renderChart(trendBody, 'line', {
                    labels: rows.map(function (row) {
                        return formatTrendLabel(row.time_slice, trendPeriod);
                    }),
                    series: [
                        {
                            name: '行为次数',
                            data: rows.map(function (row) { return Number(row.cnt) || 0; })
                        }
                    ]
                }, { formatValue: chartCount });
            }).catch(function (error) {
                if (current !== trendSeq) {
                    return;
                }
                clear(trendBody);
                trendBody.appendChild(el('div', 'empty', error.message));
            });
        }

        function renderSummary() {
            var current = ++summarySeq;
            chips(summaryBar, [['categories', '按类别'], ['user', '按用户']], summaryDim, function (value) {
                summaryDim = value;
                renderSummary();
            });
            chips(summaryPeriodBar, PERIOD_DAY, summaryPeriod, function (value) {
                summaryPeriod = value;
                renderSummary();
            });
            clear(summaryBody);
            summaryBody.appendChild(el('div', 'loading', '加载中...'));
            request('app.behavior.action_summary', mergeParams({ dim: summaryDim, period: summaryPeriod }, filterState)).then(function (data) {
                if (current !== summarySeq) {
                    return;
                }
                clear(summaryBody);
                var rows = data.rows || [];
                renderChart(summaryBody, 'bar', rows.slice(0, 10).map(function (row) {
                    var label = summaryDim === 'user'
                        ? (row.user_name || row.key)
                        : annotateCategories(row.key || '-');
                    return { label: label, value: row.cnt };
                }), { formatValue: chartCount });
                var holder = el('div');
                var columns = summaryDim === 'user'
                    ? [
                        { key: 'user_name', label: '用户' },
                        { key: 'key', label: '用户标识' },
                        { key: 'cnt', label: '行为次数', num: true, format: num },
                        { key: 'category_cnt', label: '行为类别数', num: true, format: num }
                    ]
                    : [
                        {
                            key: 'key',
                            label: '行为类别',
                            format: annotationFormatter(annotateCategories)
                        },
                        { key: 'cnt', label: '行为次数', num: true, format: num },
                        { key: 'user_cnt', label: '用户数', num: true, format: num }
                    ];
                renderTable(holder, columns, rows, {
                    defaultSortKey: 'cnt',
                    defaultSortDir: 'desc',
                    exportName: 'behavior_summary.csv'
                });
                summaryBody.appendChild(holder);
            }).catch(function (error) {
                if (current !== summarySeq) {
                    return;
                }
                clear(summaryBody);
                summaryBody.appendChild(el('div', 'empty', error.message));
            });
        }

        function refreshAll() {
            renderDetail();
            renderTrend();
            renderSummary();
        }
        buildFilterBar(filterHost, [
            { key: 'user', label: '用户', placeholder: '用户名 / 组织路径' },
            { key: 'site', label: '位置', placeholder: '位置关键字' },
            { key: 'action', label: '动作', type: 'select', options: ACTION_OPTIONS }
        ], filterState, refreshAll);
        renderDetail();
        renderTrend();
        renderSummary();
    }

    function loadBbs(root) {
        rankPage(root, {
            title: '论坛热帖访问',
            hint: '论坛热帖访问排行，支持打开原帖链接',
            apiName: 'app.behavior.bbs_rank',
            chips: [
                { key: 'period', items: PERIOD_DAY, default: '1day' }
            ],
            fields: [
                { key: 'user', label: '用户', placeholder: '用户名 / 组织路径' },
                { key: 'site', label: '位置', placeholder: '位置关键字' },
                { key: 'categories', label: '类别', placeholder: '热帖类别关键字' },
                { key: 'action', label: '动作', type: 'select', options: ACTION_OPTIONS }
            ],
            columns: [
                { key: 'title', label: '帖子标题' },
                { key: 'categories', label: '类别', format: annotationFormatter(annotateCategories) },
                {
                    key: 'bbs_url',
                    label: '原帖链接',
                    value: function (row) { return row.bbs_url || '-'; },
                    link: function (row) { return row.bbs_url || ''; }
                },
                { key: 'bbs_id', label: '帖子 ID' },
                { key: 'cnt', label: '访问次数', num: true, format: num },
                { key: 'user_cnt', label: '用户数', num: true, format: num }
            ],
            chartValue: 'cnt',
            chartLabel: 'title',
            chartFormat: chartCount,
            sortKey: 'cnt',
            exportName: 'bbs_rank.csv'
        });
    }

    function loadIm(root) {
        rankPage(root, {
            title: '即时通讯',
            hint: '按通讯工具、用户或会话明细查看即时通讯行为',
            apiName: 'app.behavior.im_rank',
            chips: [
                { key: 'dim', items: [['chatype', '按通讯工具'], ['user', '按用户'], ['session', '会话明细']], default: 'chatype' }
            ],
            fields: [
                { key: 'user', label: '用户', placeholder: '用户名 / 组织路径' },
                { key: 'site', label: '位置', placeholder: '位置关键字' },
                { key: 'chatype', label: '通讯工具', placeholder: '如 QQ / 微信' },
                { key: 'action', label: '动作', type: 'select', options: ACTION_OPTIONS }
            ],
            columns: function (data, chipState) {
                if (chipState.dim === 'user') {
                    return [
                        { key: 'user_name', label: '用户' },
                        { key: 'key', label: '用户标识' },
                        { key: 'cnt', label: '会话次数', num: true, format: num },
                        { key: 'chatype_cnt', label: '通讯工具数', num: true, format: num },
                        { key: 'session_cnt', label: '会话数', num: true, format: num }
                    ];
                }
                if (chipState.dim === 'session') {
                    return [
                        { key: 'user_name', label: '用户' },
                        {
                            key: 'chatype',
                            label: '通讯工具',
                            format: annotationFormatter(annotateChatype)
                        },
                        { key: 'session', label: '会话' },
                        { key: 'cnt', label: '会话次数', num: true, format: num }
                    ];
                }
                return [
                    {
                        key: 'key',
                        label: '通讯工具',
                        format: annotationFormatter(annotateChatype)
                    },
                    { key: 'cnt', label: '会话次数', num: true, format: num },
                    { key: 'user_cnt', label: '用户数', num: true, format: num },
                    { key: 'session_cnt', label: '会话数', num: true, format: num }
                ];
            },
            chartValue: function (chipState) { return chipState.dim === 'session' ? '' : 'cnt'; },
            chartLabel: function (chipState) { return chipState.dim === 'user' ? 'user_name' : 'key'; },
            chartLabelFormat: function (value, chipState) {
                return chipState.dim === 'chatype' ? annotateChatype(value) : value;
            },
            chartFormat: chartCount,
            sortKey: 'cnt',
            exportName: 'im_rank.csv'
        });
    }

    function loadTerminal(root) {
        rankPage(root, {
            title: '终端类型排行',
            hint: '按终端类型统计接入数量与用户覆盖，并展示按日趋势',
            apiName: 'app.terminal.term_rank',
            chips: [
                { key: 'period', items: PERIOD_DAY, default: '1day' }
            ],
            fields: [
                { key: 'user', label: '用户', placeholder: '用户名 / 组织路径' },
                { key: 'site', label: '位置', placeholder: '位置关键字' },
                { key: 'terminal', label: '终端编码', placeholder: '可选' }
            ],
            columns: [
                { key: 'terminal_label', label: '终端类型', value: function (row) { return row.terminal_label || row.key; } },
                { key: 'key', label: '终端编码' },
                { key: 'cnt', label: '接入数', num: true, format: num },
                { key: 'user_cnt', label: '用户数', num: true, format: num }
            ],
            chartValue: 'cnt',
            chartLabel: 'terminal_label',
            chartFormat: chartCount,
            sortKey: 'cnt',
            exportName: 'terminal_rank.csv',
            trend: {
                title: '终端接入趋势',
                hint: '按日汇总终端接入次数',
                apiName: 'app.trend.term_trend',
                name: '接入次数',
                format: chartCount
            }
        });
    }

    function loadShare(root) {
        rankPage(root, {
            title: '共享接入排行',
            hint: '按用户汇总共享终端，点击用户查看全部终端明细',
            apiName: 'app.terminal.share_rank',
            chips: [
                { key: 'period', items: PERIOD_DAY, default: '1day' }
            ],
            fields: [
                { key: 'user', label: '用户', placeholder: '用户名 / 组织路径' },
                { key: 'site', label: '位置', placeholder: '位置关键字' },
                { key: 'terminal', label: '终端编码', placeholder: '可选' }
            ],
            columns: [
                {
                    key: 'user_name',
                    label: '用户',
                    onClick: function (row) { openShareDetail(root, row); }
                },
                { key: 'key', label: '用户标识' },
                { key: 'shared_cnt', label: '最大共享终端数', num: true, format: num },
                { key: 'terminal_cnt', label: '终端数', num: true, format: num },
                { key: 'site_cnt', label: '位置数', num: true, format: num }
            ],
            chartValue: 'shared_cnt',
            chartLabel: 'user_name',
            chartFormat: chartCount,
            sortKey: 'shared_cnt',
            exportName: 'share_rank.csv'
        });
    }

    function loadRisk(root) {
        rankPage(root, {
            title: '风险终端排行',
            hint: '按风险等级、风险类型与次数排行',
            apiName: 'app.terminal.risk_rank',
            chips: [
                { key: 'period', items: PERIOD_DAY, default: '1day' }
            ],
            fields: [
                { key: 'user', label: '用户', placeholder: '用户名 / 组织路径' },
                { key: 'site', label: '位置', placeholder: '位置关键字' },
                { key: 'risk_type', label: '风险类型', placeholder: '如 木马' },
                {
                    key: 'risk_level',
                    label: '风险等级',
                    type: 'select',
                    options: [['', '全部'], ['高', '高'], ['中', '中'], ['低', '低']]
                }
            ],
            columns: [
                { key: 'key', label: '威胁名称' },
                { key: 'risk_type', label: '风险类型', format: annotationFormatter(annotateRiskType) },
                { key: 'risk_level', label: '风险等级', format: annotationFormatter(annotateRiskLevel) },
                { key: 'cnt', label: '次数', num: true, format: num },
                { key: 'user_cnt', label: '用户数', num: true, format: num }
            ],
            chartValue: 'cnt',
            chartLabel: 'key',
            chartFormat: chartCount,
            sortKey: 'cnt',
            exportName: 'risk_rank.csv',
            trend: {
                title: '风险趋势',
                hint: '按日汇总风险次数（优先风险终端表，缺数据时回退风险报表）',
                apiName: 'app.trend.risk_trend',
                name: '风险次数',
                format: chartCount
            }
        });
    }

    function loadVirus(root) {
        rankPage(root, {
            title: '网关杀毒排行',
            hint: '网关杀毒命中排行与按日趋势',
            apiName: 'app.terminal.virus_rank',
            chips: [
                { key: 'period', items: PERIOD_DAY, default: '1day' }
            ],
            fields: [
                { key: 'user', label: '用户', placeholder: '用户名 / 组织路径' },
                { key: 'site', label: '位置', placeholder: '位置关键字' },
                { key: 'virus_type', label: '病毒类型', placeholder: '病毒类型关键字' }
            ],
            columns: [
                { key: 'key', label: '病毒类型' },
                { key: 'cnt', label: '威胁次数', num: true, format: num },
                { key: 'user_cnt', label: '用户数', num: true, format: num }
            ],
            chartValue: 'cnt',
            chartLabel: 'key',
            chartFormat: chartCount,
            sortKey: 'cnt',
            exportName: 'virus_rank.csv',
            trend: {
                title: '网关杀毒趋势',
                hint: '按日汇总病毒威胁命中次数',
                apiName: 'app.trend.virus_trend',
                name: '威胁次数',
                format: chartCount
            }
        });
    }

    function loadRiskReport(root) {
        rankPage(root, {
            title: '风险报表',
            hint: '按风险类别与内容统计',
            apiName: 'app.risk.risk_report',
            chips: [
                { key: 'period', items: PERIOD_DAY, default: '1day' }
            ],
            fields: [
                { key: 'user', label: '用户', placeholder: '用户名 / 组织路径' },
                { key: 'risk_type', label: '风险类别', placeholder: '风险类别关键字' }
            ],
            columns: [
                { key: 'risk_type', label: '风险类别', format: annotationFormatter(annotateRiskType) },
                { key: 'risk_content', label: '风险内容', format: annotationFormatter(annotateRiskContent) },
                { key: 'cnt', label: '次数', num: true, format: num },
                { key: 'user_cnt', label: '用户数', num: true, format: num },
                {
                    key: 'user_names',
                    label: '涉及用户',
                    value: function (row) { return row.user_names || '未识别'; }
                }
            ],
            chartValue: 'cnt',
            chartLabel: 'risk_content',
            chartLabelFormat: annotateRiskContent,
            chartFormat: chartCount,
            sortKey: 'cnt',
            exportName: 'risk_report.csv'
        });
    }

    function loadProfile(root) {
        rankPage(root, {
            title: '人员行为画像',
            hint: '风险权重 = 风险次数 × 3 + 行为次数',
            apiName: 'app.risk.user_profile',
            fields: [
                { key: 'user', label: '用户', placeholder: '用户名 / 组织路径' }
            ],
            columns: [
                {
                    key: 'user_name',
                    label: '用户',
                    onClick: function (row) { openProfileDetail(root, row); }
                },
                { key: 'key', label: '用户标识' },
                { key: 'risk_cnt', label: '风险次数', num: true, format: num },
                { key: 'action_cnt', label: '行为次数', num: true, format: num },
                { key: 'score', label: '风险分值', num: true, format: num }
            ],
            chartValue: 'score',
            chartLabel: 'user_name',
            chartFormat: chartCount,
            sortKey: 'score',
            exportName: 'user_profile.csv'
        });
    }

    function loadUserActive(root) {
        rankPage(root, {
            title: '用户活跃天数',
            hint: '按真实活跃天数展示用户排行，点击用户查看全部终端明细',
            apiName: 'app.terminal.user_active',
            fields: [
                { key: 'user', label: '用户', placeholder: '用户名 / 组织路径' },
                { key: 'site', label: '位置', placeholder: '位置关键字' },
                { key: 'terminal', label: '终端编码', placeholder: '可选' }
            ],
            columns: [
                {
                    key: 'user_name',
                    label: '用户',
                    onClick: function (row) { openUserActiveDetail(root, row); }
                },
                { key: 'key', label: '用户标识' },
                { key: 'days', label: '活跃天数', num: true, format: num },
                { key: 'terminal_cnt', label: '终端数', num: true, format: num },
                { key: 'site_cnt', label: '位置数', num: true, format: num }
            ],
            chartValue: 'days',
            chartLabel: 'user_name',
            chartFormat: chartCount,
            sortKey: 'days',
            exportName: 'user_active.csv'
        });
    }

    function formField(labelText, input) {
        var label = el('label');
        label.id = nextDomId('field-' + state.active);
        if (!input.id) {
            input.id = label.id + '-input';
        }
        label.appendChild(el('span', '', labelText));
        label.appendChild(input);
        return label;
    }

    function loadImport(root) {
        var uploadSection = section('本地上传导入', 'JSON Lines 格式（每行一个 JSON 对象），单文件最大 8MB（文档 2.3）');
        root.appendChild(uploadSection.node);

        var grid = el('div', 'form-grid');
        grid.id = nextDomId('form-' + state.active);
        var tableInput = el('input');
        tableInput.value = 'badash_ext';
        var dateInput = el('input');
        dateInput.placeholder = 'YYYYMMDD，留空使用服务器当天';
        var appInput = el('input');
        appInput.value = APP_ID;
        var fileInput = el('input');
        fileInput.type = 'file';
        fileInput.accept = '.json,.jsonl,.txt';
        fileInput.id = grid.id + '-file';

        grid.appendChild(formField('表名(table)', tableInput));
        grid.appendChild(formField('日期(date)', dateInput));
        grid.appendChild(formField('目标应用(app)', appInput));
        grid.appendChild(formField('JSON 文件', fileInput));
        uploadSection.body.appendChild(grid);

        var previewBox = el('pre', 'preview-box', '选择文件后可先点击“校验预览”，再执行导入。');
        uploadSection.body.appendChild(previewBox);

        var actions = el('div', 'form-actions');
        var previewBtn = el('button', 'btn-ghost', '校验预览');
        var uploadBtn = el('button', 'btn-primary', '上传并导入');
        var uploadResult = el('span', 'result');
        actions.appendChild(previewBtn);
        actions.appendChild(uploadBtn);
        actions.appendChild(uploadResult);
        uploadSection.body.appendChild(actions);

        var fileContent = '';
        fileInput.onchange = function () {
            fileContent = '';
            var file = fileInput.files && fileInput.files[0];
            if (!file) {
                previewBox.textContent = '未选择文件';
                return;
            }
            if (file.size > 8 * 1024 * 1024) {
                previewBox.textContent = '文件超过 8MB 限制';
                uploadResult.className = 'result error';
                uploadResult.textContent = '文件过大';
                return;
            }
            var reader = new FileReader();
            reader.onload = function () {
                fileContent = String(reader.result || '');
                previewBox.textContent = '已选择 ' + file.name + '（' + file.size + ' 字节），点击“校验预览”验证 JSON 格式。';
            };
            reader.onerror = function () {
                previewBox.textContent = '读取文件失败';
            };
            reader.readAsText(file, 'utf-8');
        };

        function uploadContent(previewOnly) {
            if (!fileContent) {
                uploadResult.className = 'result error';
                uploadResult.textContent = '请先选择 JSON 文件';
                return;
            }
            uploadResult.className = 'result';
            uploadResult.textContent = previewOnly ? '校验中...' : '导入中...';
            request('app.data.upload', {
                table: tableInput.value,
                date: dateInput.value,
                app: appInput.value,
                content: fileContent,
                preview: previewOnly ? true : false
            }).then(function (data) {
                if (previewOnly) {
                    previewBox.textContent = '校验通过：共 ' + data.lines + ' 行，' + data.bytes + ' 字节\n字段：' +
                        (data.columns || []).join(', ') + '\n\n示例：\n' +
                        JSON.stringify(data.sample || [], null, 2);
                    uploadResult.textContent = '预览完成';
                } else {
                    previewBox.textContent = '导入成功：表 ' + data.table + '，' + data.lines + ' 行，日期 ' + data.date;
                    uploadResult.textContent = '导入成功';
                }
            }).catch(function (error) {
                uploadResult.className = 'result error';
                uploadResult.textContent = (previewOnly ? '校验失败：' : '导入失败：') + error.message;
            });
        }
        previewBtn.onclick = function () { uploadContent(true); };
        uploadBtn.onclick = function () { uploadContent(false); };

        var s = section('按服务器路径导入', '填写服务器上的数据目录或文件路径（文档 2.3）');
        root.appendChild(s.node);

        var grid2 = el('div', 'form-grid');
        grid2.id = nextDomId('form-' + state.active);
        var pathInput = el('input');
        pathInput.placeholder = '数据所在路径，支持目录或文件';
        var pathTableInput = el('input');
        pathTableInput.value = 'badash_ext';
        var pathDateInput = el('input');
        pathDateInput.placeholder = 'YYYYMMDD，留空使用服务器当天';
        var pathAppInput = el('input');
        pathAppInput.value = APP_ID;
        grid2.appendChild(formField('表名(table)', pathTableInput));
        grid2.appendChild(formField('数据路径(path)', pathInput));
        grid2.appendChild(formField('日期(date)', pathDateInput));
        grid2.appendChild(formField('目标应用(app)', pathAppInput));
        s.body.appendChild(grid2);

        var pathActions = el('div', 'form-actions');
        var submit = el('button', 'btn-ghost', '开始导入');
        var result = el('span', 'result');
        pathActions.appendChild(submit);
        pathActions.appendChild(result);
        s.body.appendChild(pathActions);

        submit.onclick = function () {
            result.className = 'result';
            result.textContent = '导入中...';
            request('app.data.import', {
                table: pathTableInput.value,
                path: pathInput.value,
                date: pathDateInput.value,
                app: pathAppInput.value
            }).then(function (data) {
                result.textContent = '导入成功：表 ' + data.table + '，日期 ' + data.date;
            }).catch(function (error) {
                result.className = 'result error';
                result.textContent = '导入失败：' + error.message;
            });
        };

        var autoSection = section('自动导入目录', 'task.build_mdd 定时扫描并导入');
        root.appendChild(autoSection.node);
        autoSection.body.appendChild(el('div', 'note-box',
            '将 JSON 文件放入应用目录下的 config/import/ 即可自动导入。文件名约定：<table>.json（按服务器当天）或 <table>@YYYYMMDD.json；表名多级路径使用点号，例如 badash_ext@20261215.json。导入成功移动到 done/，失败移动到 failed/。'));
    }

    function loadView(root) {
        var s = section('视图生成', '视图参数与示例（文档 2.4）');
        root.appendChild(s.node);

        var grid = el('div', 'form-grid');
        grid.id = nextDomId('form-' + state.active);
        var textarea = el('textarea');
        textarea.value = JSON.stringify({
            table: 'badash_ext',
            view: 'bv_dept',
            key: '["dept"]',
            value: '[["cost,i,vint64"],["user"]]',
            filter: "(not_null(user) = '')",
            period: '1day',
            save_days: 180,
            forces: 1000,
            app: APP_ID,
            combine: 'ignore'
        }, null, 2);
        var wrapper = el('label');
        wrapper.appendChild(el('span', '', '视图参数（JSON，字段含义见文档 2.4.2）'));
        wrapper.appendChild(textarea);
        wrapper.style.gridColumn = '1 / -1';
        grid.appendChild(wrapper);
        s.body.appendChild(grid);

        var actions = el('div', 'form-actions');
        var submit = el('button', 'btn-ghost', '生成视图');
        var result = el('span', 'result');
        actions.appendChild(submit);
        actions.appendChild(result);
        s.body.appendChild(actions);

        var taskSection = section('任务与 DSL 状态', '查看 regedit.conf、DSL 文件与自动导入暂存文件');
        var taskToolbar = el('div', 'form-actions');
        var refreshTasks = el('button', 'btn-ghost', '刷新状态');
        taskToolbar.appendChild(refreshTasks);
        taskSection.body.appendChild(taskToolbar);
        var taskBody = el('div');
        taskSection.body.appendChild(taskBody);
        root.appendChild(taskSection.node);

        function loadTasks() {
            clear(taskBody);
            taskBody.appendChild(el('div', 'loading', '加载中...'));
            return request('app.data.tasks', {}).then(function (data) {
                clear(taskBody);
                var regTitle = el('div', 'subsection-title', 'regedit.conf');
                taskBody.appendChild(regTitle);
                var pre = el('pre', 'preview-box', data.regedit || '（未读取到 regedit.conf）');
                taskBody.appendChild(pre);

                var filesTitle = el('div', 'subsection-title', 'DSL 文件（' + (data.dsl_dir || '') + '）');
                taskBody.appendChild(filesTitle);
                var filesHolder = el('div');
                renderTable(filesHolder, [
                    { key: 'name', label: '文件名' },
                    { key: 'size', label: '大小(字节)', num: true, format: num },
                    { key: 'mtime', label: '修改时间' }
                ], data.dsl_files || [], { exportName: 'dsl_files.csv' });
                taskBody.appendChild(filesHolder);

                var spoolTitle = el('div', 'subsection-title', '自动导入暂存（' + (data.import_spool_dir || '') + '）');
                taskBody.appendChild(spoolTitle);
                var spoolFiles = data.import_spool_files || [];
                taskBody.appendChild(el('div', 'note-box', spoolFiles.length > 0
                    ? '待导入文件：' + spoolFiles.join('、')
                    : '当前没有待导入文件。'));
            }).catch(function (error) {
                clear(taskBody);
                taskBody.appendChild(el('div', 'empty', error.message));
            });
        }
        refreshTasks.onclick = loadTasks;

        submit.onclick = function () {
            var payload;
            try {
                payload = JSON.parse(textarea.value);
            } catch (error) {
                result.className = 'result error';
                result.textContent = 'JSON 格式错误：' + error.message;
                return;
            }
            result.className = 'result';
            result.textContent = '生成中...';
            request('app.data.view', payload).then(function (data) {
                result.textContent = '视图已生成：' + (data.dsl || '');
                loadTasks();
            }).catch(function (error) {
                result.className = 'result error';
                result.textContent = '生成失败：' + error.message;
            });
        };

        loadTasks();
    }

    function loadSql(root) {
        var s = section('SQL 调试工作台', '只读调试：支持 SELECT / EXPLAIN / DESC（文档 2.1.4、3.3）');
        root.appendChild(s.node);

        var grid = el('div', 'form-grid');
        grid.id = nextDomId('form-' + state.active);
        var textarea = el('textarea');
        textarea.value = 'select /* COLLECT:collector.date@core */ time_slice, sum(up_flux) up_flux, sum(down_flux) down_flux\n' +
            'from `[0-9]*/midtable/user_flux_trend/1hour,{{START}}-{{END}}`\n' +
            'group by time_slice order by time_slice limit 24';
        var wrapper = el('label');
        wrapper.appendChild(el('span', '', 'SQL 语句（{{START}} / {{END}} 会自动替换为当前查询日期）'));
        wrapper.appendChild(textarea);
        wrapper.style.gridColumn = '1 / -1';
        grid.appendChild(wrapper);
        s.body.appendChild(grid);

        var actions = el('div', 'form-actions');
        var runBtn = el('button', 'btn-primary', '执行查询');
        var explainBtn = el('button', 'btn-ghost', '查看执行计划');
        var sqlResult = el('span', 'result');
        actions.appendChild(runBtn);
        actions.appendChild(explainBtn);
        actions.appendChild(sqlResult);
        s.body.appendChild(actions);

        var descBar = el('div', 'toolbar sql-desc-bar');
        var tableSelect = document.createElement('select');
        var periodInput = el('input');
        periodInput.value = '1day';
        periodInput.placeholder = '1day / 1week / 1month';
        var descBtn = el('button', 'btn-ghost', '查看表结构');
        descBar.appendChild(el('span', 'filter-label', '表结构：'));
        descBar.appendChild(tableSelect);
        descBar.appendChild(periodInput);
        descBar.appendChild(descBtn);
        s.body.appendChild(descBar);

        var summary = el('div', 'sql-summary');
        var sqlUsed = el('pre', 'preview-box sql-used');
        sqlUsed.style.display = 'none';
        var resultHolder = el('div');
        s.body.appendChild(summary);
        s.body.appendChild(sqlUsed);
        s.body.appendChild(resultHolder);

        request('app.meta.tables', {}).then(function (data) {
            var tables = data.tables || [];
            for (var i = 0; i < tables.length; i++) {
                var option = document.createElement('option');
                option.value = tables[i].name;
                option.textContent = tables[i].title + '（' + tables[i].name + '）';
                tableSelect.appendChild(option);
            }
        }).catch(function () {
        });

        function showResult(data) {
            clear(resultHolder);
            summary.textContent = '返回 ' + (data.row_count || 0) + ' 行，耗时 ' + (data.elapsed_ms || 0) + ' ms';
            if (data.sql) {
                sqlUsed.style.display = '';
                sqlUsed.textContent = data.sql;
            } else {
                sqlUsed.style.display = 'none';
            }
            var rows = data.rows || [];
            if (rows.length === 0) {
                resultHolder.appendChild(el('div', 'empty', data.raw ? data.raw : '查询结果为空'));
                return;
            }
            var columns = data.columns || [];
            if (columns.length === 0) {
                for (var key in rows[0]) {
                    if (Object.prototype.hasOwnProperty.call(rows[0], key) && key !== '$ID') {
                        columns.push({ name: key, type: typeof rows[0][key] === 'number' ? 'number' : 'string' });
                    }
                }
            }
            var cols = [];
            for (var c = 0; c < columns.length; c++) {
                cols.push({
                    key: columns[c].name,
                    label: columns[c].name,
                    num: columns[c].type === 'number',
                    format: columns[c].type === 'number' ? num : undefined
                });
            }
            renderTable(resultHolder, cols, rows, { exportName: 'sql_result.csv' });
        }

        function execute(mode) {
            var sql = textarea.value;
            sql = sql.replace(/\{\{START\}\}/g, state.start).replace(/\{\{END\}\}/g, state.end);
            sqlResult.className = 'result';
            sqlResult.textContent = '执行中...';
            request('app.meta.query', { mode: mode, sql: sql }).then(function (data) {
                sqlResult.textContent = '执行完成';
                showResult(data);
            }).catch(function (error) {
                sqlResult.className = 'result error';
                sqlResult.textContent = '执行失败：' + error.message;
            });
        }
        runBtn.onclick = function () { execute('query'); };
        explainBtn.onclick = function () { execute('explain'); };
        descBtn.onclick = function () {
            sqlResult.className = 'result';
            sqlResult.textContent = '查询表结构中...';
            request('app.meta.query', {
                mode: 'desc',
                table: tableSelect.value,
                period: periodInput.value
            }).then(function (data) {
                sqlResult.textContent = '表结构查询完成';
                showResult(data);
            }).catch(function (error) {
                sqlResult.className = 'result error';
                sqlResult.textContent = '表结构查询失败：' + error.message;
            });
        };
    }

    function loadMeta(root) {
        var s = section('可查询的中间表', '文档 2.1.5，点击查看表结构');
        var body = el('div');
        body.id = s.id + '-list-content';
        s.body.appendChild(body);
        root.appendChild(s.node);

        var schemaSection = section('表结构', '查看字段与类型');
        schemaSection.node.style.display = 'none';
        root.appendChild(schemaSection.node);

        body.appendChild(el('div', 'loading', '加载中...'));
        return request('app.meta.tables', {}).then(function (data) {
            clear(body);
            var list = el('div', 'table-list');
            list.id = s.id + '-list';
            var tables = data.tables || [];
            for (var i = 0; i < tables.length; i++) {
                var item = el('div', 'table-item');
                item.id = list.id + '-item-' + (i + 1);
                item.appendChild(el('strong', '', tables[i].title));
                item.appendChild(el('span', '', tables[i].name + ' · ' + tables[i].periods.join('/')));
                item.onclick = (function (table) {
                    return function () {
                        schemaSection.node.style.display = '';
                        clear(schemaSection.body);
                        schemaSection.body.appendChild(el('div', 'loading', '加载中...'));
                        request('app.meta.schema', { table: table }).then(function (schema) {
                            clear(schemaSection.body);
                            if (schema.columns) {
                                renderTable(schemaSection.body, [
                                    { key: 'name', label: '字段' },
                                    { key: 'type', label: '类型' },
                                    { key: 'params', label: '存储/备注' }
                                ], schema.columns);
                            } else {
                                var pre = el('pre', '', schema.raw || '');
                                schemaSection.body.appendChild(pre);
                            }
                        }).catch(function (error) {
                            clear(schemaSection.body);
                            schemaSection.body.appendChild(el('div', 'empty', error.message));
                        });
                    };
                })(tables[i].name);
                list.appendChild(item);
            }
            body.appendChild(list);
        }).catch(function (error) {
            clear(body);
            body.appendChild(el('div', 'empty', error.message));
        });
    }

    var modules = [
        { id: 'overview', title: '概览', eyebrow: '数据总览', subtitle: '行为感知系统 · 近 7 天关键指标与流量趋势', icon: 'grid', load: loadOverview },
        { id: 'flux', title: '流量排行', eyebrow: '流量分析', subtitle: '按用户或组织组查看总流量、上下行与行为次数排行', icon: 'bar', load: loadFlux },
        { id: 'duration', title: '时长排行', eyebrow: '流量分析', subtitle: '应用使用时长排行与流量对照', icon: 'clock', load: loadDuration },
        { id: 'duration-slice', title: '应用时长分布', eyebrow: '流量分析', subtitle: '按具体应用汇总使用时长、用户数与流量', icon: 'clock', load: loadDurationSlice },
        { id: 'flux-trend', title: '流速趋势', eyebrow: '流量分析', subtitle: '按用户 / 组织组 / 通道查看流速变化趋势', icon: 'trend', load: loadFluxTrend },
        { id: 'user-trend', title: '用户趋势', eyebrow: '流量分析', subtitle: '在线用户与登录用户随时间的变化趋势', icon: 'users', load: loadUserTrend },
        { id: 'domain', title: '域名访问', eyebrow: '应用与域名', subtitle: '域名访问排行与网站访问趋势', icon: 'globe', load: loadDomain },
        { id: 'http', title: 'HTTP 分析', eyebrow: '应用与域名', subtitle: '按协议类型或文件类型统计 HTTP 流量', icon: 'code', load: loadHttp },
        { id: 'behavior', title: '上网行为', eyebrow: '应用与域名', subtitle: '行为明细排行、行为趋势与行为汇总', icon: 'layers', load: loadBehavior },
        { id: 'bbs', title: '论坛热帖', eyebrow: '应用与域名', subtitle: '论坛热帖访问排行与原帖链接', icon: 'chat', load: loadBbs },
        { id: 'im', title: '即时通讯', eyebrow: '应用与域名', subtitle: '通讯工具排行、用户维度与会话明细', icon: 'message', load: loadIm },
        { id: 'terminal', title: '终端类型', eyebrow: '终端与风险', subtitle: '接入终端类型分布与按日趋势', icon: 'device', load: loadTerminal },
        { id: 'share', title: '共享接入', eyebrow: '终端与风险', subtitle: '共享接入用户与共享终端数排行', icon: 'share', load: loadShare },
        { id: 'risk', title: '风险终端', eyebrow: '终端与风险', subtitle: '风险等级、威胁名称、风险类型与按日趋势', icon: 'shield', load: loadRisk },
        { id: 'virus', title: '网关杀毒', eyebrow: '终端与风险', subtitle: '网关杀毒命中排行与按日趋势', icon: 'bug', load: loadVirus },
        { id: 'risk-report', title: '风险报表', eyebrow: '终端与风险', subtitle: '风险类别、风险内容与涉及用户统计', icon: 'alert', load: loadRiskReport },
        { id: 'profile', title: '人员画像', eyebrow: '终端与风险', subtitle: '风险权重 = 风险次数 × 3 + 行为次数', icon: 'user', load: loadProfile },
        { id: 'user-active', title: '用户活跃', eyebrow: '终端与风险', subtitle: '用户活跃天数与终端/位置覆盖排行', icon: 'activity', load: loadUserActive },
        { id: 'import', title: '数据导入', eyebrow: '工具', subtitle: '本地上传、预览校验、路径导入与自动导入', icon: 'upload', load: loadImport },
        { id: 'view', title: '视图生成', eyebrow: '工具', subtitle: '生成可保存的查询视图并查看任务状态', icon: 'code', load: loadView },
        { id: 'sql', title: 'SQL 调试', eyebrow: '工具', subtitle: '只读 SQL 查询、执行计划与表结构查看', icon: 'database', load: loadSql },
        { id: 'meta', title: '表结构', eyebrow: '工具', subtitle: '查看可查询的中间表与字段结构', icon: 'table', load: loadMeta }
    ];

    var navGroups = [
        { title: '总览', items: ['overview'] },
        { title: '流量分析', items: ['flux', 'duration', 'duration-slice', 'flux-trend', 'user-trend'] },
        { title: '应用与域名', items: ['domain', 'http', 'behavior', 'bbs', 'im'] },
        { title: '终端与风险', items: ['terminal', 'share', 'risk', 'virus', 'risk-report', 'profile', 'user-active'] },
        { title: '工具', items: ['import', 'view', 'sql', 'meta'] }
    ];

    function moduleById(id) {
        for (var i = 0; i < modules.length; i++) {
            if (modules[i].id === id) {
                return modules[i];
            }
        }
        return null;
    }

    function closeSidebar() {
        var appEl = document.getElementById('app');
        if (appEl) {
            appEl.classList.remove('sidebar-open');
        }
    }

    var statusMode = 'ok';
    var clockTimer = null;

    function updateClock() {
        if (!statusEl) {
            return;
        }
        var now = formatLocalTime();
        var text = '本地时间 ' + now;
        if (statusMode === 'loading') {
            text = '加载中 · ' + now;
        } else if (statusMode === 'error') {
            text = '数据异常 · ' + now;
        }
        statusEl.textContent = text;
        statusEl.className = 'status' + (statusMode === 'error' ? ' error' : '');
    }

    function startClock() {
        updateClock();
        if (!clockTimer) {
            clockTimer = window.setInterval(updateClock, 1000);
        }
    }

    function setStatus(text, isError) {
        var isLoading = text === '加载中...';
        statusMode = isError ? 'error' : (isLoading ? 'loading' : 'ok');
        updateClock();
        var dot = document.getElementById('sync-dot');
        var title = document.getElementById('sync-title');
        var time = document.getElementById('sync-time');
        if (isError) {
            if (dot) {
                dot.classList.add('error');
            }
            if (title) {
                title.textContent = '数据加载异常';
            }
            if (time) {
                time.textContent = text || '请稍后重试';
            }
            return;
        }
        if (dot) {
            dot.classList.remove('error');
        }
        if (isLoading) {
            if (title) {
                title.textContent = '正在加载数据';
            }
            if (time) {
                time.textContent = '正在同步数据';
            }
            return;
        }
        if (title) {
            title.textContent = '数据同步正常';
        }
        if (time) {
            time.textContent = '最近更新 ' + formatLocalTime();
        }
        var generated = document.getElementById('generated-at');
        if (generated) {
            generated.textContent = '生成时间：' + formatLocalDateTime();
        }
    }

    function renderTabs() {
        var tabs = document.getElementById('tabs');
        if (!tabs) {
            return;
        }
        var previousScrollTop = tabs.scrollTop;
        clear(tabs);
        for (var g = 0; g < navGroups.length; g++) {
            var group = el('div', 'nav-group');
            group.appendChild(el('div', 'nav-section', navGroups[g].title));
            for (var j = 0; j < navGroups[g].items.length; j++) {
                var module = moduleById(navGroups[g].items[j]);
                if (!module) {
                    continue;
                }
                var tab = el('button', 'nav-item' + (module.id === state.active ? ' active' : ''));
                tab.type = 'button';
                tab.id = 'tab-' + module.id;
                tab.setAttribute('data-module', module.id);
                tab.appendChild(iconNode(module.icon));
                tab.appendChild(el('span', '', module.title));
                tab.onclick = (function (item) {
                    return function () {
                        closeSidebar();
                        activate(item);
                    };
                })(module);
                group.appendChild(tab);
            }
            tabs.appendChild(group);
        }
        tabs.scrollTop = previousScrollTop;
        var currentTitle = document.getElementById('current-title');
        var activeModule = moduleById(state.active);
        if (currentTitle && activeModule) {
            currentTitle.textContent = activeModule.title;
        }
    }

    var activateSeq = 0;

    function activate(module) {
        var current = ++activateSeq;
        state.active = module.id;
        renderTabs();
        clear(panel);
        var loading = el('div', 'loading', '加载中...');
        loading.id = 'loading-' + module.id;
        panel.appendChild(loading);
        var view = el('div', 'view');
        view.id = 'view-' + module.id;
        var heading = el('div', 'page-heading');
        var headingText = el('div');
        headingText.appendChild(el('span', 'eyebrow', module.eyebrow || '模块'));
        headingText.appendChild(el('h1', '', module.title));
        headingText.appendChild(el('p', '', module.subtitle || ''));
        heading.appendChild(headingText);
        var meta = el('div', 'heading-meta');
        meta.appendChild(el('span', 'pill', '数据范围：' + toDash(state.start) + ' ~ ' + toDash(state.end)));
        heading.appendChild(meta);
        view.appendChild(heading);
        panel.appendChild(view);
        setStatus('加载中...', false);
        var done = function () {
            if (loading.parentNode) {
                loading.parentNode.removeChild(loading);
            }
        };
        var result = module.load(view);
        if (result && typeof result.then === 'function') {
            result.then(function () {
                done();
                if (current === activateSeq) {
                    setStatus('已更新', false);
                }
            }).catch(function (error) {
                done();
                if (current === activateSeq) {
                    setStatus(error.message || '加载失败', true);
                }
            });
        } else {
            done();
            if (current === activateSeq) {
                setStatus('已更新', false);
            }
        }
    }

    function readFilters() {
        var start = toApiDate(document.getElementById('start-date').value);
        var end = toApiDate(document.getElementById('end-date').value);
        if (start.length === 8) {
            state.start = start;
        }
        if (end.length === 8) {
            state.end = end;
        }
        if (state.start > state.end) {
            var tmp = state.start;
            state.start = state.end;
            state.end = tmp;
        }
    }

    function init() {
        panel = document.getElementById('panel');
        statusEl = document.getElementById('status');
        TOKEN = getUrlParam('token');

        var end = new Date();
        var start = new Date(end.getTime() - 6 * 86400000);
        document.getElementById('start-date').value = toInputDate(start);
        document.getElementById('end-date').value = toInputDate(end);
        document.getElementById('generated-at').textContent = '生成时间：' + formatLocalDateTime();
        startClock();

        readFilters();
        renderTabs();

        var appEl = document.getElementById('app');
        var menuBtn = document.getElementById('menu-toggle');
        var overlay = document.getElementById('sidebar-overlay');
        if (menuBtn) {
            menuBtn.onclick = function () {
                if (appEl) {
                    appEl.classList.toggle('sidebar-open');
                }
            };
        }
        if (overlay) {
            overlay.onclick = closeSidebar;
        }

        document.getElementById('refresh').onclick = function () {
            readFilters();
            activate(moduleById(state.active) || modules[0]);
        };

        activate(modules[0]);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
