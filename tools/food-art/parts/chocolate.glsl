float map(vec3 p){ gid=0; float d=9.; for(int i=0;i<3;i++){ vec3 c=i==0?vec3(-.38,-.05,.22):i==1?vec3(.42,.0,.10):vec3(.02,.30,-.22); vec3 q=rr(float(i)*2.+1.)*(p-c); float e=box(q,vec3(.40,.10,.28),.03); e=max(e,-(box(vec3(abs(q.x)-.19,q.y-.12,q.z),vec3(.012,.06,.4),.01)))-.0; d=min(d,e);} return d; }
M mat(int id,vec3 p,vec3 n){ return M(vec3(.19,.065,.025),.22,.06,.02); }
