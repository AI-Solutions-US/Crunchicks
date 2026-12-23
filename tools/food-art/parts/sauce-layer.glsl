float map(vec3 p){ gid=0; float a=atan(p.z,p.x); float R0=.93+.10*sin(a*4.+1.)+.07*sin(a*7.)+.03*sin(a*13.); float r=length(p.xz); float dr=pow(max(0.,sin(a*3.5+.8)),6.)*.16*smoothstep(.75,1.,r); vec3 q=p; q.y+=dr; float th=.055+.018*sin(r*14.+a*2.); return cyl(q,R0,th,.05)*.7; }
M mat(int id,vec3 p,vec3 n){ return M(mix(vec3(.90,.52,.24),vec3(.80,.34,.10),fbm(p*5.)),.12,.06,.22); }
