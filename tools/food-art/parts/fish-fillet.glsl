float map(vec3 p){ gid=0; vec3 q=p; q.y-=.05*sin(p.x*2.); float k=smoothstep(-1.1,1.1,p.x); float d=box(q,vec3(1.12,.20-.05*k,mix(.80,.58,k)),.17); if(d>.25) return d-.12; return d-crust(p+9.,9.)*.06; }
M mat(int id,vec3 p,vec3 n){ return M(crustCol(p+9.,9.,0.)*vec3(1.06,1.08,1.05),.5,.04,.05); }
