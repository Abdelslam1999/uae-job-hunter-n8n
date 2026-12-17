const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const dir = path.join(__dirname, '../workflows');
const main = JSON.parse(fs.readFileSync(path.join(dir, 'uae-job-hunter-v1.0.0-public.json')));
const handler = JSON.parse(fs.readFileSync(path.join(dir, 'uae-job-hunter-error-handler-v1.0.0-public.json')));
const node = name => main.nodes.find(n => n.name === name);
const config = JSON.parse(node('Job Search Configuration').parameters.jsonOutput);
const run = (name, values, refs = {}) => {
  const input = values.map(json => ({json}));
  const context = {
    $input: { all: () => input, first: () => input[0] },
    $: key => {
      const rows = key === 'Job Search Configuration' ? [config] : refs[key];
      if (!rows) throw new Error(`Missing mock node: ${key}`);
      const items = rows.map(json => ({json}));
      return {first: () => items[0], all: () => items, itemMatching: i => items[i]};
    }
  };
  return JSON.parse(JSON.stringify(vm.runInNewContext(`(function(){${node(name).parameters.jsCode}\n})()`, context, {timeout: 1000}))).map(i => i.json);
};
const base = {source:'Indeed',title:'IT Support Engineer',company:'Example Company',location:'Dubai',country:'ae',salary_raw:'AED 6,000 - AED 8,000 a month',application_url:'https://example.com/jobs/1',role_priority:'High',match_category:'Possible match',match_score:80,evidence_coverage:50,salary_status:'Meets preferred salary',job_key:'it support engineer|example company|dubai'};

test('templates are inactive, unpinned and have valid connection targets', () => {
  for (const w of [main, handler]) {
    const names = new Set(w.nodes.map(n => n.name));
    assert.equal(names.size, w.nodes.length);
    assert.equal(w.active, false);
    assert.deepEqual(w.pinData, {});
    assert.ok(!w.id && !w.meta && !w.settings.errorWorkflow);
    for (const n of w.nodes) {
      assert.ok(!n.credentials && !n.webhookId);
      if (n.parameters.chatId) assert.equal(n.parameters.chatId, 'REPLACE_WITH_TELEGRAM_CHAT_ID');
      if (n.parameters.sendTo) assert.equal(n.parameters.sendTo, 'you@example.com');
      if (n.parameters.dataTableId) assert.equal(n.parameters.dataTableId.value, '');
      if (n.parameters.jsCode) new vm.Script(`(function(){${n.parameters.jsCode}\n})`);
    }
    for (const [source, c] of Object.entries(w.connections)) {
      assert.ok(names.has(source));
      for (const output of c.main) for (const target of output) assert.ok(names.has(target.node));
    }
  }
  assert.deepEqual(config.professional_experience, []);
  assert.equal(config.candidate_nationality, null);
});

test('freshness: current, old, outside UAE and missing date', () => {
  const jobs = [
    {...base,posted_date:new Date().toISOString()},
    {...base,posted_date:new Date(Date.now()-72*3600000).toISOString()},
    {...base,country:'gb',location:'London'},
    {...base,posted_date:null}
  ];
  const [r] = run('Filter Location and Freshness',[{source:'Indeed',total_jobs:4,jobs}]);
  assert.equal(r.statistics.accepted,2);
  assert.equal(r.statistics.rejected_location,1);
  assert.equal(r.statistics.rejected_old_jobs,1);
  assert.equal(r.statistics.unknown_posting_date,1);
});

test('salary filtering and explicit exclusions', () => {
  const jobs = [base,{...base,salary_raw:'AED 48,000 a year'},{...base,salary_raw:null},{...base,title:'IT Sales'},{...base,title:'IT Support Engineer - UAE nationals only'},{...base,description:'Commission-only'}];
  const [r] = run('Filter Salary and Eligibility',[{jobs}]);
  assert.equal(r.statistics.accepted,2);
  assert.equal(r.statistics.rejected_low_salary,1);
  assert.equal(r.statistics.rejected_job_title,1);
  assert.equal(r.statistics.rejected_nationality,1);
  assert.equal(r.statistics.rejected_commission_only,1);
  assert.equal(r.statistics.salary_unknown,1);
});

test('deduplication and persisted notification exclusion', () => {
  const [r] = run('Remove Duplicate Jobs',[{jobs:[base,{...base,source:'LinkedIn'},{...base,title:'Unrelated',role_priority:'Unrelated'}]}]);
  assert.equal(r.statistics.unique_jobs,1);
  assert.equal(r.statistics.duplicates_removed,1);
  const refs = {'Remove Duplicate Jobs':[r]};
  assert.equal(run('Exclude Previously Notified Jobs',[{}],refs)[0].statistics.new_jobs,1);
  assert.equal(run('Exclude Previously Notified Jobs',[{job_key:r.jobs[0].job_key,notified_at:'2026-12-16T00:00:00Z'}],refs)[0].statistics.new_jobs,0);
});

test('report batching, escaping and empty report', () => {
  const jobs = Array.from({length: 5},(_,i)=>({...base,title:`IT Support <${i}>`}));
  const r = run('Format Telegram Report',[{jobs}]);
  assert.equal(r.length,2);
  assert.equal(r[0].jobs_in_batch,4);
  assert.ok(r[0].message.includes('&lt;0&gt;'));
  assert.equal(run('Format Telegram Report',[{jobs:[]}])[0].jobs_in_batch,0);
});

test('failed Telegram batches are detected and only successful jobs prepared', () => {
  const refs = {'Format Telegram Report':[{jobs:[base]},{jobs:[{...base,job_key:'other'}]}]};
  const success = {ok:true,result:{message_id:1,date:1797379200}};
  const failure = {error:'synthetic failure'};
  assert.equal(run('Detect Delivery Failures',[success,failure],refs)[0].failed_messages,1);
  assert.equal(run('Detect Delivery Failures',[success,success],refs).length,0);
  const r = run('Prepare Job History Records',[success,failure],refs);
  assert.equal(r.length,1);
  assert.equal(r[0].job_key,base.job_key);
});
