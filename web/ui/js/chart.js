(function (global) {
    'use strict';

    var COLORS = ['#3b82f6', '#14b8a6', '#f59e0b', '#8b5cf6', '#e11d48', '#0891b2'];
    var registered = [];
    var resizeBound = false;

    function colorAt(index) {
        return COLORS[index % COLORS.length];
    }

    function hexToRgba(hex, alpha) {
        var value = String(hex || '').replace('#', '');
        if (value.length === 3) {
            value = value.charAt(0) + value.charAt(0) +
                value.charAt(1) + value.charAt(1) +
                value.charAt(2) + value.charAt(2);
        }
        var r = parseInt(value.slice(0, 2), 16) || 0;
        var g = parseInt(value.slice(2, 4), 16) || 0;
        var b = parseInt(value.slice(4, 6), 16) || 0;
        return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
    }

    function prepare(canvas) {
        var dpr = window.devicePixelRatio || 1;
        var width = canvas.clientWidth || parseInt(canvas.getAttribute('width'), 10) || 640;
        var height = canvas.clientHeight || parseInt(canvas.getAttribute('height'), 10) || 280;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        var ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);
        return { ctx: ctx, width: width, height: height };
    }

    function niceMax(value) {
        if (!isFinite(value) || value <= 0) {
            return 1;
        }
        var exp = Math.pow(10, Math.floor(Math.log(value) / Math.LN10));
        var unit = value / exp;
        var step = 1;
        if (unit > 5) {
            step = 10;
        } else if (unit > 2) {
            step = 5;
        } else if (unit > 1) {
            step = 2;
        }
        return step * exp;
    }

    function shorten(label, max) {
        var text = String(label === undefined || label === null ? '' : label);
        if (text.length <= max) {
            return text;
        }
        return text.slice(0, max - 1) + '…';
    }

    function compact(value) {
        var num = Number(value) || 0;
        var abs = Math.abs(num);
        if (abs >= 100000000) {
            return (num / 100000000).toFixed(1).replace(/\.0$/, '') + '亿';
        }
        if (abs >= 10000) {
            return (num / 10000).toFixed(1).replace(/\.0$/, '') + '万';
        }
        return String(Math.round(num * 10) / 10);
    }

    function fitLabel(ctx, label, maxWidth, minChars) {
        var text = String(label === undefined || label === null ? '' : label);
        if (ctx.measureText(text).width <= maxWidth) {
            return text;
        }
        while (text.length > minChars && ctx.measureText(text + '…').width > maxWidth) {
            text = text.slice(0, text.length - 1);
        }
        return text + '…';
    }

    function ensureTooltip(canvas) {
        var wrap = canvas.parentNode;
        if (!wrap) {
            return null;
        }
        var tip = wrap.querySelector('.chart-tooltip');
        if (!tip) {
            tip = document.createElement('div');
            tip.className = 'chart-tooltip';
            wrap.appendChild(tip);
        }
        return tip;
    }

    function fillTooltip(tip, title, rows) {
        if (!tip) {
            return;
        }
        tip.textContent = '';
        var head = document.createElement('div');
        head.className = 'chart-tooltip-title';
        head.textContent = title;
        tip.appendChild(head);
        for (var i = 0; i < rows.length; i++) {
            var row = document.createElement('div');
            row.className = 'chart-tooltip-row';
            var dot = document.createElement('i');
            dot.className = 'chart-tooltip-dot';
            dot.style.background = rows[i].color;
            var name = document.createElement('span');
            name.className = 'chart-tooltip-name';
            name.textContent = rows[i].name;
            var value = document.createElement('strong');
            value.className = 'chart-tooltip-value';
            value.textContent = rows[i].value;
            row.appendChild(dot);
            row.appendChild(name);
            row.appendChild(value);
            tip.appendChild(row);
        }
    }

    function positionTooltip(tip, canvas, anchorX, anchorY) {
        var wrap = canvas.parentNode;
        if (!tip || !wrap) {
            return;
        }
        tip.classList.add('visible');
        var tipW = tip.offsetWidth;
        var tipH = tip.offsetHeight;
        var wrapW = wrap.clientWidth;
        var wrapH = wrap.clientHeight;
        var x = canvas.offsetLeft + anchorX + 14;
        if (x + tipW > wrapW - 8) {
            x = canvas.offsetLeft + anchorX - tipW - 14;
        }
        if (x < 8) {
            x = 8;
        }
        if (x + tipW > wrapW - 8) {
            x = Math.max(8, wrapW - tipW - 8);
        }
        var y = canvas.offsetTop + anchorY - tipH / 2;
        if (y < 8) {
            y = 8;
        }
        if (y + tipH > wrapH - 8) {
            y = Math.max(8, wrapH - tipH - 8);
        }
        tip.style.left = Math.round(x) + 'px';
        tip.style.top = Math.round(y) + 'px';
    }

    function hideTooltip(canvas) {
        var wrap = canvas.parentNode;
        if (!wrap) {
            return;
        }
        var tip = wrap.querySelector('.chart-tooltip');
        if (tip) {
            tip.classList.remove('visible');
        }
    }

    function cleanup(canvas) {
        var old = canvas.__badashChart;
        if (!old) {
            return;
        }
        canvas.removeEventListener('mousemove', old.onMove);
        canvas.removeEventListener('mouseleave', old.onLeave);
        canvas.removeEventListener('touchstart', old.onMove);
        canvas.removeEventListener('touchmove', old.onMove);
        canvas.removeEventListener('touchend', old.onLeave);
        if (old.rec) {
            var index = registered.indexOf(old.rec);
            if (index !== -1) {
                registered.splice(index, 1);
            }
        }
        canvas.__badashChart = null;
        hideTooltip(canvas);
    }

    function registerChart(rec) {
        for (var i = registered.length - 1; i >= 0; i--) {
            if (!registered[i].canvas.isConnected) {
                registered.splice(i, 1);
            }
        }
        registered.push(rec);
        if (!resizeBound) {
            resizeBound = true;
            window.addEventListener('resize', function () {
                for (var j = registered.length - 1; j >= 0; j--) {
                    var item = registered[j];
                    if (!item.canvas.isConnected) {
                        registered.splice(j, 1);
                        continue;
                    }
                    if (typeof item.redraw === 'function') {
                        item.redraw();
                    }
                }
            });
        }
    }

    function drawEmpty(state, message) {
        var ctx = state.ctx;
        ctx.fillStyle = '#94a3b8';
        ctx.font = '13px "Segoe UI", "Microsoft YaHei", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(message || '暂无数据', state.width / 2, state.height / 2);
    }

    function drawYAxis(state, box, maxValue, steps, formatValue) {
        var ctx = state.ctx;
        ctx.strokeStyle = '#eef2f8';
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px "Segoe UI", "Microsoft YaHei", Arial, sans-serif';
        ctx.textAlign = 'right';
        ctx.lineWidth = 1;
        for (var i = 0; i <= steps; i++) {
            var y = Math.round(box.top + (box.height / steps) * i) + 0.5;
            var value = maxValue - (maxValue / steps) * i;
            var text = formatValue ? formatValue(value) : compact(value);
            ctx.beginPath();
            ctx.moveTo(box.left, y);
            ctx.lineTo(box.left + box.width, y);
            ctx.stroke();
            ctx.fillText(shorten(text, 12), box.left - 8, y + 4);
        }
    }

    function buildLinePath(ctx, points, smooth) {
        ctx.beginPath();
        if (!points.length) {
            return;
        }
        ctx.moveTo(points[0].x, points[0].y);
        if (!smooth || points.length < 3) {
            for (var i = 1; i < points.length; i++) {
                ctx.lineTo(points[i].x, points[i].y);
            }
            return;
        }
        for (var j = 0; j < points.length - 1; j++) {
            var p0 = points[Math.max(0, j - 1)];
            var p1 = points[j];
            var p2 = points[j + 1];
            var p3 = points[Math.min(points.length - 1, j + 2)];
            var c1x = p1.x + (p2.x - p0.x) / 6;
            var c1y = p1.y + (p2.y - p0.y) / 6;
            var c2x = p2.x - (p3.x - p1.x) / 6;
            var c2y = p2.y - (p3.y - p1.y) / 6;
            var minY = Math.min(p1.y, p2.y);
            var maxY = Math.max(p1.y, p2.y);
            if (c1y < minY || c1y > maxY) {
                c1y = p1.y + (p2.y - p1.y) / 3;
            }
            if (c2y < minY || c2y > maxY) {
                c2y = p2.y - (p2.y - p1.y) / 3;
            }
            ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2.x, p2.y);
        }
    }

    function drawBarModel(model) {
        var state = model.state;
        var ctx = state.ctx;
        var box = model.box;
        ctx.clearRect(0, 0, state.width, state.height);
        drawYAxis(state, box, model.maxValue, 5, model.formatValue);

        var items = model.items;
        var slot = model.slot;
        var barWidth = model.barWidth;
        var baseY = box.top + box.height;
        ctx.textAlign = 'center';
        ctx.font = '11px "Segoe UI", "Microsoft YaHei", Arial, sans-serif';

        for (var j = 0; j < items.length; j++) {
            var value = Number(items[j].value) || 0;
            var h = model.maxValue === 0 ? 0 : (value / model.maxValue) * box.height;
            var x = box.left + slot * j + (slot - barWidth) / 2;
            var y = baseY - h;
            var active = model.hoverIndex === j;

            var gradient = ctx.createLinearGradient(0, y, 0, baseY);
            gradient.addColorStop(0, colorAt(j));
            gradient.addColorStop(1, hexToRgba(colorAt(j), active ? 0.55 : 0.32));
            ctx.fillStyle = gradient;
            ctx.beginPath();
            if (typeof ctx.roundRect === 'function') {
                ctx.roundRect(x, y, barWidth, Math.max(1, h), [5, 5, 2, 2]);
            } else {
                ctx.rect(x, y, barWidth, Math.max(1, h));
            }
            ctx.fill();

            if (active) {
                ctx.strokeStyle = colorAt(j);
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }

            ctx.fillStyle = '#64748b';
            ctx.fillText(fitLabel(ctx, items[j].label, Math.max(28, slot * 0.78), 2), x + barWidth / 2, baseY + 18);
            if (h > 20) {
                ctx.fillStyle = active ? '#1d4ed8' : '#475569';
                ctx.fillText(shorten(model.formatValue(value), 10), x + barWidth / 2, y - 6);
            }
        }
    }

    function bar(canvas, items, options) {
        cleanup(canvas);
        if (!items || items.length === 0) {
            var emptyState = prepare(canvas);
            drawEmpty(emptyState, (options && options.emptyText) || '暂无数据');
            return;
        }
        var formatValue = (options && options.formatValue) || compact;
        var maxValue = 0;
        for (var i = 0; i < items.length; i++) {
            var v = Number(items[i].value) || 0;
            if (v > maxValue) {
                maxValue = v;
            }
        }
        maxValue = niceMax(maxValue);
        var state = prepare(canvas);
        var box = {
            left: 62,
            top: 20,
            width: Math.max(40, state.width - 82),
            height: Math.max(40, state.height - 58)
        };
        var slot = box.width / items.length;
        var model = {
            canvas: canvas,
            state: state,
            box: box,
            maxValue: maxValue,
            slot: slot,
            barWidth: Math.max(6, Math.min(42, slot * 0.56)),
            items: items,
            formatValue: formatValue,
            hoverIndex: -1
        };
        drawBarModel(model);
        var tip = ensureTooltip(canvas);

        function hide() {
            if (model.hoverIndex !== -1) {
                model.hoverIndex = -1;
                drawBarModel(model);
            }
            if (tip) {
                tip.classList.remove('visible');
            }
        }

        function onMove(evt) {
            var point = evt.touches && evt.touches.length ? evt.touches[0] : evt;
            var rect = canvas.getBoundingClientRect();
            if (!rect.width) {
                return;
            }
            var currentState = model.state;
            var currentBox = model.box;
            var x = (point.clientX - rect.left) * (currentState.width / rect.width);
            if (x < currentBox.left || x > currentBox.left + currentBox.width) {
                hide();
                return;
            }
            var idx = Math.floor((x - currentBox.left) / model.slot);
            idx = Math.max(0, Math.min(items.length - 1, idx));
            if (model.hoverIndex !== idx) {
                model.hoverIndex = idx;
                drawBarModel(model);
            }
            var item = items[idx];
            fillTooltip(tip, String(item.label), [{
                color: colorAt(idx),
                name: '数值',
                value: formatValue(item.value)
            }]);
            var barCenter = currentBox.left + model.slot * idx + model.slot / 2;
            positionTooltip(tip, canvas, barCenter, currentBox.top + currentBox.height * 0.3);
        }

        canvas.addEventListener('mousemove', onMove);
        canvas.addEventListener('mouseleave', hide);
        canvas.addEventListener('touchstart', onMove, { passive: true });
        canvas.addEventListener('touchmove', onMove, { passive: true });
        canvas.addEventListener('touchend', hide);

        var rec = {
            canvas: canvas,
            redraw: function () {
                if (!canvas.isConnected) {
                    return;
                }
                model.hoverIndex = -1;
                model.state = prepare(canvas);
                model.box = {
                    left: 62,
                    top: 20,
                    width: Math.max(40, model.state.width - 82),
                    height: Math.max(40, model.state.height - 58)
                };
                model.slot = model.box.width / items.length;
                model.barWidth = Math.max(6, Math.min(42, model.slot * 0.56));
                if (tip) {
                    tip.classList.remove('visible');
                }
                drawBarModel(model);
            }
        };
        canvas.__badashChart = { onMove: onMove, onLeave: hide, rec: rec };
        registerChart(rec);
    }

    function drawLineModel(model) {
        var state = model.state;
        var ctx = state.ctx;
        var box = model.box;
        var labels = model.labels;
        var series = model.series;
        var stepX = model.stepX;
        ctx.clearRect(0, 0, state.width, state.height);
        drawYAxis(state, box, model.maxValue, 5, model.formatValue);

        ctx.textAlign = 'center';
        ctx.font = '11px "Segoe UI", "Microsoft YaHei", Arial, sans-serif';
        var maxLabels = Math.max(2, Math.floor(box.width / 82));
        var labelStep = Math.max(1, Math.ceil(labels.length / maxLabels));
        for (var l = 0; l < labels.length; l++) {
            if (l % labelStep !== 0 && l !== labels.length - 1) {
                continue;
            }
            ctx.fillStyle = '#94a3b8';
            var text = String(labels[l]);
            var labelX = box.left + stepX * l;
            var half = ctx.measureText(text).width / 2;
            if (labelX + half > box.left + box.width) {
                labelX = box.left + box.width - half;
            }
            if (labelX - half < box.left) {
                labelX = box.left + half;
            }
            ctx.fillText(text, labelX, box.top + box.height + 18);
        }

        var pointSets = [];
        for (var s = 0; s < series.length; s++) {
            var pts = [];
            var data = series[s].data || [];
            for (var p = 0; p < labels.length; p++) {
                var value = Number(data[p]) || 0;
                pts.push({
                    x: box.left + stepX * p,
                    y: box.top + box.height - (model.maxValue === 0 ? 0 : (value / model.maxValue) * box.height)
                });
            }
            pointSets.push(pts);
        }

        var smooth = labels.length > 1 && labels.length <= 48;
        var bottomY = box.top + box.height;

        if (pointSets.length > 0 && pointSets[0].length > 1) {
            var first = pointSets[0];
            var gradient = ctx.createLinearGradient(0, box.top, 0, bottomY);
            gradient.addColorStop(0, hexToRgba(colorAt(0), 0.26));
            gradient.addColorStop(0.72, hexToRgba(colorAt(0), 0.05));
            gradient.addColorStop(1, hexToRgba(colorAt(0), 0));
            buildLinePath(ctx, first, smooth);
            ctx.lineTo(first[first.length - 1].x, bottomY);
            ctx.lineTo(first[0].x, bottomY);
            ctx.closePath();
            ctx.fillStyle = gradient;
            ctx.fill();
        }

        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        for (var k = 0; k < pointSets.length; k++) {
            ctx.strokeStyle = colorAt(k);
            ctx.lineWidth = 2.4;
            buildLinePath(ctx, pointSets[k], smooth);
            ctx.stroke();
        }

        if (labels.length <= 32) {
            for (var d = 0; d < pointSets.length; d++) {
                for (var q = 0; q < pointSets[d].length; q++) {
                    ctx.beginPath();
                    ctx.fillStyle = '#ffffff';
                    ctx.strokeStyle = colorAt(d);
                    ctx.lineWidth = 2;
                    ctx.arc(pointSets[d][q].x, pointSets[d][q].y, 2.8, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                }
            }
        }

        var legendX = box.left;
        var legendY = box.top - 22;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '11.5px "Segoe UI", "Microsoft YaHei", Arial, sans-serif';
        for (var t = 0; t < series.length; t++) {
            ctx.fillStyle = colorAt(t);
            ctx.beginPath();
            ctx.arc(legendX + 4, legendY, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#475569';
            var name = String(series[t].name || '');
            ctx.fillText(name, legendX + 14, legendY + 1);
            legendX += 14 + ctx.measureText(name).width + 18;
        }
        ctx.textBaseline = 'alphabetic';

        if (model.hoverIndex >= 0 && model.hoverIndex < labels.length) {
            var hoverX = box.left + stepX * model.hoverIndex;
            ctx.save();
            ctx.strokeStyle = 'rgba(148, 163, 184, .7)';
            ctx.lineWidth = 1;
            if (ctx.setLineDash) {
                ctx.setLineDash([4, 4]);
            }
            ctx.beginPath();
            ctx.moveTo(hoverX, box.top);
            ctx.lineTo(hoverX, bottomY);
            ctx.stroke();
            ctx.restore();

            for (var h = 0; h < pointSets.length; h++) {
                var hp = pointSets[h][model.hoverIndex];
                ctx.beginPath();
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = colorAt(h);
                ctx.lineWidth = 2.5;
                ctx.arc(hp.x, hp.y, 5, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.beginPath();
                ctx.fillStyle = colorAt(h);
                ctx.arc(hp.x, hp.y, 2.6, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    function line(canvas, labels, series, options) {
        cleanup(canvas);
        if (!labels || labels.length === 0 || !series || series.length === 0) {
            var emptyState = prepare(canvas);
            drawEmpty(emptyState, (options && options.emptyText) || '暂无数据');
            return;
        }
        var formatValue = (options && options.formatValue) || compact;
        var maxValue = 0;
        for (var s = 0; s < series.length; s++) {
            var data = series[s].data || [];
            for (var p = 0; p < data.length; p++) {
                var v = Number(data[p]) || 0;
                if (v > maxValue) {
                    maxValue = v;
                }
            }
        }
        maxValue = niceMax(maxValue);
        var state = prepare(canvas);
        var box = {
            left: 62,
            top: 44,
            width: Math.max(40, state.width - 82),
            height: Math.max(40, state.height - 78)
        };
        var stepX = labels.length > 1 ? box.width / (labels.length - 1) : 0;
        var model = {
            canvas: canvas,
            state: state,
            box: box,
            maxValue: maxValue,
            stepX: stepX,
            labels: labels,
            series: series,
            formatValue: formatValue,
            hoverIndex: -1
        };
        drawLineModel(model);
        var tip = ensureTooltip(canvas);

        function hide() {
            if (model.hoverIndex !== -1) {
                model.hoverIndex = -1;
                drawLineModel(model);
            }
            if (tip) {
                tip.classList.remove('visible');
            }
        }

        function onMove(evt) {
            var point = evt.touches && evt.touches.length ? evt.touches[0] : evt;
            var rect = canvas.getBoundingClientRect();
            if (!rect.width) {
                return;
            }
            var currentState = model.state;
            var currentBox = model.box;
            var currentStep = model.stepX;
            var x = (point.clientX - rect.left) * (currentState.width / rect.width);
            if (x < currentBox.left - 14 || x > currentBox.left + currentBox.width + 14) {
                hide();
                return;
            }
            var idx = labels.length === 1 ? 0 : Math.round((x - currentBox.left) / currentStep);
            idx = Math.max(0, Math.min(labels.length - 1, idx));
            if (model.hoverIndex !== idx) {
                model.hoverIndex = idx;
                drawLineModel(model);
            }
            var rows = [];
            for (var i = 0; i < series.length; i++) {
                var seriesData = series[i].data || [];
                var raw = Number(seriesData[idx]) || 0;
                rows.push({
                    color: colorAt(i),
                    name: String(series[i].name || ''),
                    value: formatValue(raw)
                });
            }
            fillTooltip(tip, String(labels[idx]), rows);
            positionTooltip(tip, canvas, currentBox.left + currentStep * idx, currentState.height * 0.34);
        }

        canvas.addEventListener('mousemove', onMove);
        canvas.addEventListener('mouseleave', hide);
        canvas.addEventListener('touchstart', onMove, { passive: true });
        canvas.addEventListener('touchmove', onMove, { passive: true });
        canvas.addEventListener('touchend', hide);

        var rec = {
            canvas: canvas,
            redraw: function () {
                if (!canvas.isConnected) {
                    return;
                }
                model.hoverIndex = -1;
                model.state = prepare(canvas);
                model.box = {
                    left: 62,
                    top: 44,
                    width: Math.max(40, model.state.width - 82),
                    height: Math.max(40, model.state.height - 78)
                };
                model.stepX = labels.length > 1 ? model.box.width / (labels.length - 1) : 0;
                if (tip) {
                    tip.classList.remove('visible');
                }
                drawLineModel(model);
            }
        };
        canvas.__badashChart = { onMove: onMove, onLeave: hide, rec: rec };
        registerChart(rec);
    }

    global.BadashChart = {
        bar: bar,
        line: line,
        colorAt: colorAt
    };
})(window);
