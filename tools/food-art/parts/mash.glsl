float map(vec3 p){ gid=0; float a=atan(p.z,p.x),r=length(p.xz); float d=dome(p,.98,.56); d-=.055*sin(a*1.+r*17.)*smoothstep(1.02,.7,r)+.03*(fbm(p*5.)-.5); return d*.62; }
M mat(int id,vec3 p,vec3 n){ vec3 c=mix(vec3(.96,.84,.55),vec3(.93,.76,.42),fbm(p*4.)); float s=step(.86,vn(p*24.)); return M(mix(c,vec3(.12,.09,.05),s*.7),.32,.045,.25); }
