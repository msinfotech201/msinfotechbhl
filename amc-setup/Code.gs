const PROJECT = 'msinfotech-f0035';

function setup() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('newTickets').timeBased().everyMinutes(10).create();
  ScriptApp.newTrigger('dailyDue').timeBased().everyDays(1).atHour(9).create();
}
function ticketsAfter(time) {
  const res = UrlFetchApp.fetch('https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents:runQuery', {
    method: 'post', contentType: 'application/json',
    headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken()},
    payload: JSON.stringify({structuredQuery: {from: [{collectionId: 'tickets'}],
      where: {fieldFilter: {field: {fieldPath: 'created'}, op: 'GREATER_THAN', value: {integerValue: String(time)}}}}})
  });
  return JSON.parse(res.getContentText()).filter(r => r.document).map(r => {
    const o = {};
    for (const k in r.document.fields) o[k] = Object.values(r.document.fields[k])[0];
    return o;
  });
}
function read(col) {
  let out = [], page = '';
  do {
    const res = UrlFetchApp.fetch('https://firestore.googleapis.com/v1/projects/' + PROJECT +
      '/databases/(default)/documents/' + col + '?pageSize=300&pageToken=' + page,
      {headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken()}});
    const j = JSON.parse(res.getContentText());
    (j.documents || []).forEach(d => {
      const o = {id: d.name.split('/').pop()};
      for (const k in d.fields) o[k] = Object.values(d.fields[k])[0];
      out.push(o);
    });
    page = j.nextPageToken || '';
  } while (page);
  return out;
}
function mail(subject, lines) {
  if (lines.length) MailApp.sendEmail(Session.getEffectiveUser().getEmail(), subject, lines.join('\n'));
}
function newTickets() {
  const props = PropertiesService.getScriptProperties();
  const last = Number(props.getProperty('last') || 0);
  const fresh = ticketsAfter(last);
  mail('MSinfotech: naye support ticket', fresh.map(t => t.client + ': ' + t.subject + ' - ' + t.details));
  if (fresh.length) props.setProperty('last', String(Math.max(...fresh.map(t => Number(t.created)))));
}
function dailyDue() {
  const limit = Utilities.formatDate(new Date(Date.now() + 30 * 864e5), 'Asia/Kolkata', 'yyyy-MM-dd');
  mail('MSinfotech: AMC expiry alert', read('amc').filter(c => c.end <= limit).map(c => c.client + ': ' + c.end));
}
