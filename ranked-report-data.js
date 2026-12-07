(() => {
  const format = new Intl.NumberFormat('vi-VN', {maximumFractionDigits: 8});
  const percent = new Intl.NumberFormat('vi-VN', {style: 'percent', maximumFractionDigits: 1});
  const date = new Intl.DateTimeFormat('vi-VN', {dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh'});
  const ns = 'http://www.w3.org/2000/svg';
  const nav = document.querySelector('nav.toc');
  if (!nav) return;

  function node(tag, text) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function point(tag, attributes) {
    const element = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    return element;
  }

  function chart(rows, name) {
    const values = rows.map(row => row.value);
    const minimum = Math.min(...values);
    const range = Math.max(...values) - minimum || 1;
    const coords = rows.map((row, index) => [14 + index * 372 / (rows.length - 1), 65 - (row.value - minimum) / range * 50]);
    const chart = point('svg', {viewBox:'0 0 400 86', width:'400', height:'86', role:'img','aria-label':name});
    chart.append(point('line',{x1:14,x2:386,y1:69,y2:69,stroke:'#b1cbc1'}));
    chart.append(point('polyline',{points:coords.map(pair=>pair.join(',')).join(' '),stroke:'#08745d','stroke-width':2.5,fill:'none'}));
    for (const [index,[cx,cy]] of coords.entries()) {
      const dot = point('circle',{cx,cy,r:3.5,fill:'#08745d'});
      const tip = point('title',{});
      tip.textContent = rows[index].period+' · '+format.format(rows[index].value);
      dot.append(tip);
      chart.append(dot);
    }
    return chart;
  }

  function render(section, publishedAt) {
    const heading = document.getElementById(section.id);
    if (!heading) return;
    const panel = node('div');
    panel.className = 'svg-figure report-data-update';
    panel.append(node('h4', 'Dữ liệu cập nhật'), node('p', 'Xuất bản '+date.format(new Date(publishedAt))+' (giờ Việt Nam)'));
    const series = new Map();
    for (const row of section.rows) {
      const key = JSON.stringify([row.metric.toLowerCase(), row.unit]);
      if (!series.has(key)) series.set(key, []);
      series.get(key).push(row);
    }
    for (const rows of series.values()) {
      rows.sort((a,b)=>a.period.localeCompare(b.period));
      const latest = rows.at(-1);
      const previous = rows.at(-2);
      const name = latest.metric;
      const details = node('details');
      const value = row => format.format(row.value)+(row.unit ? ' '+row.unit : '');
      details.append(node('summary', name+' · '+latest.period+' · '+value(latest)));
      if (rows.length > 1) {
        details.append(chart(rows, name));
        const adjacent = (new Date(latest.period+'-01').getUTCFullYear()*12 + Number(latest.period.slice(-2))) -
          (new Date(previous.period+'-01').getUTCFullYear()*12 + Number(previous.period.slice(-2))) === 1;
        if (adjacent && previous.value > 0) {
          const change = (latest.value - previous.value) / previous.value;
          details.append(node('p','So với '+previous.period+' · '+(change>0?'+':'')+percent.format(change)));
        }
      }
      const table = node('table');
      const head = node('thead'), body = node('tbody'), headers = node('tr');
      for (const label of ['Kỳ','Thực tế','Mục tiêu','% hoàn thành']) {
        const cell=node('th',label);
        cell.scope='col';
        headers.append(cell);
      }
      head.append(headers);
      for (const row of rows) {
        const line = node('tr');
        const completion = row.target > 0 ? row.value / row.target : null;
        for (const field of [row.period,value(row),row.target===null?'—':format.format(row.target),completion===null?'—':percent.format(completion)]) {
          line.append(node('td',field));
        }
        body.append(line);
      }
      table.append(head,body);
      details.append(table);
      panel.append(details);
    }
    for (const insight of section.notes) panel.append(node('p',insight));
    heading.after(panel);
  }

  const link = nav.querySelector('a[href="./data-library.html"]') ?? node('a','Thư viện data raw');
  if (!link.isConnected) {
    link.href = './data-library.html';
    nav.append(link);
  }
  fetch('./published-data.json',{cache:'no-store',credentials:'omit'})
    .then(response => {
      if (!response.ok) throw new Error('Report data unavailable');
      return response.json();
    })
    .then(data => {
      if (data.publishedAt) for (const section of data.sections) render(section,data.publishedAt);
    })
    .catch(() => {
      const note=node('small','Chưa tải được dữ liệu cập nhật.');
      note.setAttribute('role','status');
      link.after(note);
    });
})();
