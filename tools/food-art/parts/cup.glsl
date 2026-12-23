float map(vec3 p){ gid=0; float d=hollow(p,.42,.60,.50,.014); return max(d,SIDE*p.z); }
M mat(int id,vec3 p,vec3 n){ float a=atan(p.z,p.x); bool inner=dot(n.xz,p.xz)<0.; vec3 c=inner?vec3(.86,.80,.70):(sin(a*14.)>0.?vec3(.90,.24,.03):vec3(.95,.90,.80)); return M(c,.4,.04,.05); }
