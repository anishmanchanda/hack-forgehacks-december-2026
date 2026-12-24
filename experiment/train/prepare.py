import hashlib, json
from pathlib import Path
import pandas as pd

questions = {}
for corpus in ['SciEntsBank','Beetle']:
    for path in sorted(Path('../../data',corpus).glob('*.parquet')):
        for row in pd.read_parquet(path).itertuples():
            key = '.'.join(row.id.split('.')[:2])
            split = {'test-uq':'uq','test-ud':'ud'}.get(path.stem,
                'tune' if hashlib.sha256(key.encode()).digest()[0]<64 else 'fit')
            if corpus=='Beetle':
                split='beetle'
            q=questions.setdefault(key,dict(id=key,text=row.question.strip(),
                reference=row.reference_answer.strip(),split=split,answers=[]))
            assert q['split']==split and q['text']==row.question.strip(), key
            q['answers'].append(dict(id=row.id,text=row.student_answer.strip(),correct=row.label==0))
from collections import Counter
print(Counter(q['split'] for q in questions.values()))
Path('../data/answers.json').write_text(json.dumps(dict(questions=list(questions.values())),separators=(',',':')))
