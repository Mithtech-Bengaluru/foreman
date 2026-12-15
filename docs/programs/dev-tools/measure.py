import json,glob,os,re,statistics as st
from datetime import datetime,timedelta,timezone
cut=datetime.now(timezone.utc)-timedelta(days=14); rows=[]
ts=lambda s: datetime.fromisoformat(s.replace('Z','+00:00'))
for f in glob.glob(os.path.expanduser('~/.claude/projects/*/*.jsonl')):
    if os.path.getmtime(f)<cut.timestamp() or 'mithtech-kit' in f: continue
    turn=None
    def close():
        if turn and 1<=turn['edits']<=5 and turn['writes']==0: rows.append(turn)
    for l in open(f,errors='ignore'):
        try: d=json.loads(l)
        except Exception: continue
        if d.get('isSidechain'): continue
        m=d.get('message') or {}; c=m.get('content')
        if d.get('type')=='user' and not d.get('isMeta') and (isinstance(c,str) or (isinstance(c,list) and not any(x.get('type')=='tool_result' for x in c if isinstance(x,dict)))):
            close(); turn=None
            if d.get('timestamp') and ts(d['timestamp'])>cut: turn=dict(f=os.path.basename(os.path.dirname(f))[-28:],t0=ts(d['timestamp']),t1=ts(d['timestamp']),out=0,ctx=0,ids=set(),tools=0,edits=0,writes=0,reads=0,res=0,bash=0)
        elif turn is not None:
            if d.get('timestamp'): turn['t1']=ts(d['timestamp'])
            if d.get('type')=='assistant':
                u=m.get('usage') or {}
                if m.get('id') not in turn['ids']:
                    turn['ids'].add(m.get('id')); turn['out']+=u.get('output_tokens',0); turn['ctx']+=u.get('input_tokens',0)+u.get('cache_creation_input_tokens',0)
                for x in c or []:
                    if isinstance(x,dict) and x.get('type')=='tool_use':
                        turn['tools']+=1; n=x['name']
                        turn['edits']+=n in('Edit','MultiEdit'); turn['writes']+=n=='Write'; turn['reads']+=n in('Read','Grep','Glob'); turn['bash']+=n=='Bash'
            elif isinstance(c,list):
                for x in c:
                    if isinstance(x,dict) and x.get('type')=='tool_result': turn['res']+=len(json.dumps(x.get('content')))
    close()
print('small-edit turns',len(rows))
for k,fn in [('minutes',lambda r:(r['t1']-r['t0']).total_seconds()/60),('output tokens',lambda r:r['out']),('new input tokens',lambda r:r['ctx']),('tool calls',lambda r:r['tools']),('read/search calls',lambda r:r['reads']),('bash calls',lambda r:r['bash']),('tool result chars',lambda r:r['res'])]:
    v=sorted(fn(r) for r in rows)
    if v: print(f"{k}: median {st.median(v):.0f}, p75 {v[int(len(v)*.75)]:.0f}")
