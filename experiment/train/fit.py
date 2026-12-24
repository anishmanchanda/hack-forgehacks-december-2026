import json
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.neural_network import MLPClassifier
from sklearn.preprocessing import StandardScaler
from scipy.special import expit
from threadpoolctl import threadpool_limits

threadpool_limits(1)
rows=json.load(open('train/features.json'))
split=np.array([r[0] for r in rows])
data=np.array([r[1:] for r in rows])
w,y=data[:,:2].T
X=data[:,2:]
t=split=='tune'
models={}
for beetle in [False,True]:
    f=(split=='fit') | ((split=='beetle') & beetle)
    weight=w[f]/w[f].mean()
    scaler=StandardScaler().fit(X[f],sample_weight=weight)
    z=scaler.transform(X)
    for name,clf in [('lr',LogisticRegression()),('mlp',MLPClassifier(hidden_layer_sizes=(24,),random_state=42,max_iter=300))]:
        clf.fit(z[f],y[f],sample_weight=weight)
        if name=='lr':
            layers=[(clf.coef_,clf.intercept_)]
        else:
            layers=list(zip([a.T for a in clf.coefs_],clf.intercepts_))
        logits=clf.predict_log_proba(z[t])
        diff=logits[:,1]-logits[:,0]
        cal=LogisticRegression(C=100).fit(diff[:,None],y[t],sample_weight=w[t])
        key=name+('_beetle' if beetle else '')
        models[key]=dict(mean=scaler.mean_.tolist(),scale=scaler.scale_.tolist(),
            layers=[dict(weights=a.tolist(),bias=b.tolist()) for a,b in layers],
            slope=cal.coef_.item(),offset=cal.intercept_.item())
        models[key]['parity']=list(zip(X[t][:64].tolist(),cal.predict_proba(diff[:64,None])[:,1].tolist()))
json.dump(models,open('train/models.json','w'))
