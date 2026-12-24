float map(vec3 p){ gid=0; float d=9.; for(int i=0;i<4;i++){ vec3 c=i==0?vec3(-.46,0,.2):i==1?vec3(.42,-.02,.28):i==2?vec3(.02,.05,-.42):vec3(.0,.50,.05); d=min(d,box(rr(float(i)+3.)*(p-c),vec3(.25),.05)); } return d-.01*fbm(p*12.); }
M mat(int id,vec3 p,vec3 n){ return M(mix(vec3(.97,.95,.88),vec3(.93,.89,.79),fbm(p*3.)),.16,.06,.35); }
