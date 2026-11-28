// Small hand-drawn SVG charts, built as strings: a donut of where the money goes, paired bars for the
// recorded year, and a cumulative savings slope. No library, no canvas — the markup is the chart, so
// it prints, scales and screenshots exactly as written.

const donutPalette = ['#b4552d', '#d98e4a', '#7a8450', '#4f772d', '#bc6c25', '#606c38', '#283618', '#dda15e', '#8a5a44', '#5f6c37', '#97562e', '#6b705c', '#a26769', '#432818', '#99582a', '#774936', '#583101', '#38040e'];

function polarPoint(center, radius, angleDegrees) {
  const angleRadians = ((angleDegrees - 90) * Math.PI) / 180;
  const point = { x: center + radius * Math.cos(angleRadians), y: center + radius * Math.sin(angleRadians) };
  return point;
}

function donutSlicePath(center, outerRadius, innerRadius, startAngle, endAngle) {
  const outerStart = polarPoint(center, outerRadius, startAngle);
  const outerEnd = polarPoint(center, outerRadius, endAngle);
  const innerEnd = polarPoint(center, innerRadius, endAngle);
  const innerStart = polarPoint(center, innerRadius, startAngle);
  const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;
  const pathText = [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    'Z',
  ].join(' ');
  return pathText;
}

// A donut of the spending lines, one slice per line, with the total written in the hole.
export function donutChart(spendingLines, totalAmount, centerLabel, formatValue) {
  const size = 260;
  const center = size / 2;
  const outerRadius = 118;
  const innerRadius = 74;
  const hasTotal = totalAmount > 0;
  const sliceMarkup = spendingLines.map((line, lineIndex) => {
    const linesBefore = spendingLines.slice(0, lineIndex);
    const beforeTotal = linesBefore.reduce((accumulated, before) => accumulated + before.amount, 0);
    const startAngle = hasTotal ? (beforeTotal / totalAmount) * 360 : 0;
    const endAngle = hasTotal ? ((beforeTotal + line.amount) / totalAmount) * 360 : 0;
    const slicePath = donutSlicePath(center, outerRadius, innerRadius, startAngle, Math.max(endAngle - 0.6, startAngle));
    const fillColour = donutPalette[lineIndex % donutPalette.length];
    const sliceElement = `<path d="${slicePath}" fill="${fillColour}"><title>${line.label}: ${formatValue(line.amount)}</title></path>`;
    return sliceElement;
  }).join('');
  const chartMarkup = `<svg viewBox="0 0 ${size} ${size}" class="chart-svg" role="img" aria-label="Donut chart of planned spending by line">${sliceMarkup}<text x="${center}" y="${center - 8}" class="donut-total">${formatValue(totalAmount)}</text><text x="${center}" y="${center + 18}" class="donut-caption">${centerLabel}</text></svg>`;
  return chartMarkup;
}

// Legend rows matching the donut, biggest line first.
export function donutLegend(spendingLines, totalAmount, formatValue, formatPct) {
  const sortedLines = [...spendingLines].sort((left, right) => right.amount - left.amount);
  const legendRows = sortedLines.map((line) => {
    const originalIndex = spendingLines.indexOf(line);
    const fillColour = donutPalette[originalIndex % donutPalette.length];
    const shareText = formatPct(totalAmount > 0 ? (line.amount / totalAmount) * 100 : 0);
    const rowMarkup = `<li class="legend-row"><span class="legend-swatch" style="background:${fillColour}"></span><span class="legend-label">${line.label}</span><span class="legend-value">${formatValue(line.amount)} · ${shareText}</span></li>`;
    return rowMarkup;
  }).join('');
  const legendMarkup = `<ul class="legend-list">${legendRows}</ul>`;
  return legendMarkup;
}

// Paired vertical bars for the recorded months: income as the pale bar, savings as the strong bar,
// one pair per month, with the month initials beneath.
export function yearBarsChart(monthHistory, formatValue) {
  const chartWidth = 720;
  const chartHeight = 250;
  const baselineY = 214;
  const topPadding = 26;
  const maxIncome = Math.max(...monthHistory.map((month) => month.income));
  const pairSlot = chartWidth / monthHistory.length;
  const barWidth = Math.floor(pairSlot / 3);
  const barsMarkup = monthHistory.map((month, monthIndex) => {
    const slotX = monthIndex * pairSlot + pairSlot / 2;
    const incomeBarHeight = Math.round((month.income / maxIncome) * (baselineY - topPadding));
    const savedBarHeight = Math.round((month.saved / maxIncome) * (baselineY - topPadding));
    const incomeX = slotX - barWidth - 2;
    const savedX = slotX + 2;
    const monthInitial = month.name.slice(0, 3);
    const pairMarkup = `<g><rect x="${incomeX}" y="${baselineY - incomeBarHeight}" width="${barWidth}" height="${incomeBarHeight}" class="bar-income"><title>${month.name} income ${formatValue(month.income)}</title></rect><rect x="${savedX}" y="${baselineY - savedBarHeight}" width="${barWidth}" height="${savedBarHeight}" class="bar-saved"><title>${month.name} saved ${formatValue(month.saved)}</title></rect><text x="${slotX}" y="${baselineY + 20}" class="bar-label">${monthInitial}</text></g>`;
    return pairMarkup;
  }).join('');
  const axisMarkup = `<line x1="0" y1="${baselineY}" x2="${chartWidth}" y2="${baselineY}" class="chart-axis" />`;
  const chartMarkup = `<svg viewBox="0 0 ${chartWidth} ${chartHeight}" class="chart-svg chart-wide" role="img" aria-label="Bar chart of monthly income and savings over twelve months">${axisMarkup}${barsMarkup}</svg>`;
  return chartMarkup;
}

// A cumulative slope of savings across the recorded months: the area under a household's patience.
export function savingsSlopeChart(monthHistory, formatValue) {
  const chartWidth = 720;
  const chartHeight = 220;
  const baselineY = 188;
  const topPadding = 18;
  const cumulativePoints = monthHistory.reduce((accumulated, month) => {
    const previousTotal = accumulated.length > 0 ? accumulated[accumulated.length - 1] : 0;
    const nextPoints = [...accumulated, previousTotal + month.saved];
    return nextPoints;
  }, []);
  const finalTotal = cumulativePoints[cumulativePoints.length - 1];
  const stepX = chartWidth / (monthHistory.length - 1);
  const pointList = cumulativePoints.map((cumulative, pointIndex) => {
    const pointX = Math.round(pointIndex * stepX);
    const pointY = Math.round(baselineY - (cumulative / finalTotal) * (baselineY - topPadding));
    const pointText = `${pointX},${pointY}`;
    return pointText;
  });
  const areaPoints = `0,${baselineY} ${pointList.join(' ')} ${chartWidth},${baselineY}`;
  const endLabel = `<text x="${chartWidth - 6}" y="${topPadding + 6}" class="slope-total">${formatValue(finalTotal)} saved in 12 months</text>`;
  const chartMarkup = `<svg viewBox="0 0 ${chartWidth} ${chartHeight}" class="chart-svg chart-wide" role="img" aria-label="Cumulative savings across the twelve recorded months"><polygon points="${areaPoints}" class="slope-area" /><polyline points="${pointList.join(' ')}" class="slope-line" />${endLabel}</svg>`;
  return chartMarkup;
}

// A horizontal meter comparing one rule group's share with its guide share. For needs and wants the
// guide is a ceiling; for savings it is a floor, and the wording says which side the group fell on.
export function ruleMeter(row, formatPct) {
  const shareWidth = Math.min(row.sharePercent, 100);
  const targetLeft = Math.min(row.targetShare, 100);
  const isSavingsRow = row.id === 'savings';
  const savingsWord = row.gapToTarget >= 0 ? 'meets the guide' : 'under the guide — the sweep closes the gap';
  const ceilingWord = row.gapToTarget > 0 ? 'over the guide' : 'within the guide';
  const stateWord = isSavingsRow ? savingsWord : ceilingWord;
  const meterMarkup = `<div class="meter ${row.tone}"><div class="meter-head"><span class="meter-name">${row.name}</span><span class="meter-reading">${formatPct(row.sharePercent)} of pay · guide ${row.targetShare}% · ${stateWord}</span></div><div class="meter-track"><div class="meter-fill" style="width:${shareWidth}%"></div><div class="meter-target" style="left:${targetLeft}%"></div></div></div>`;
  return meterMarkup;
}
