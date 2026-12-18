import * as T from "three";

// source/iii/fx/shaders.mjs
var shaders_default = {
	"blade.frag": "#include \"shade\"\nvarying vec3 worldP,worldN;\nvarying vec2 tex;\nuniform float phase,alpha,ignite;\nvoid main(){\n if(worldP.y<=.0&&uReflecting>.0)discard;\n vec3 N=normalize(worldN);\n vec3 V=normalize(cameraPosition-worldP);\n if(dot(N,V)<0.)N=-N;\n vec3 R=reflect(-V,N);\n float x=phase>1.5&&phase<2.5?tex.x:1.-tex.x;\n float t=tex.y;\n float aa=clamp(fwidth(x)*.526,.0,.14);\n vec4 scratch=grain(vec2(x*1.21,t*.295));\n float f=t*11.54-uTime*2.46+phase*4.14+x*2.172;\n float spectrum=.5+.5*sin(f+.391*sin(2.7*f));\n vec3 lime=vec3(.887,1.661,.209),grape=vec3(.481,.139,1.166);\n vec3 color=mix(grape,lime,smoothstep(.13,.831,spectrum));\n color+=vec3(.079,.381,.471)*fall(spectrum-.53,.162);\n float g=pow(sat(.5+.5*R.y),4.);\n float stripe=smoothstep(.426,.83,scratch.y);\n vec3 body=mix(vec3(.003,.004,.008),vec3(.036,.041,.068),.597*scratch.y+.297*stripe);\n body+=vec3(.091,.124,.157)*g;\n body+=vec3(.234,.283,.348)*fall(R.y-.148,.089)*(.25+.75*scratch.g);\n body+=vec3(.531,.761,.916)*spot(R,uSun,.311)*2.86;\n body+=vec3(.267,.336,.373)*p5(1.-sat(dot(N,V)));\n float outer=fall(x-.093,.041+aa)*(.047/(.041+aa))+.126*fall(x-.102,.131);\n float steel=(fall(x-.18,.012+aa)+.53*fall(x-.91,.017+aa))*.017/(.014+aa);\n float hair=fall(x-.367,.012+aa)+.284*fall(x-.64,.013+aa);\n float streak=pow(sat(.53+.47*cos(51.*x-2.7*t+phase)),13.);\n float hot=.551+1.291*pow(.5+.5*cos(13.11*t-uTime*6.72+phase),4.);\n body*=.292+.217*streak+.391*scratch.x;\n body*=.219+.657*pow(sat(.5+.5*R.x),3.);\n body*=.611+.372*smoothstep(.5,.869,x);\n body+=.087*vec3(.27,.31,.33)*smoothstep(.562,.891,x);\n body+=.031*color*streak*stripe;\n body+=steel*vec3(.673,.752,.782)*(.26+g+stripe)+hair*.099;\n body+=color*uGain*outer*hot*(2.037+ignite*2.593);\n body+=color*ignite*fall(t-.03,.18)*.461;\n put(body,alpha);\n}\n",
	"brine.frag": "#include \"shade\"\nvarying vec3 localP,worldP,worldN;\nvarying vec2 tex;\nvarying vec4 meta;\nvoid main(){\n float age=uFrame-mix(meta.x,meta.y,tex.y);\n if(age<-.5)discard;\n vec2 uv=localP.xz;\n vec4 grain0=grain(uv*.281);\n vec4 grain1=grain(uv*1.623);\n float w=2.*tex.x-1.;\n float front=smoothstep(-.5,.02,age);\n float raise=smoothstep(-1.,3.5,uFrame-mix(meta.z,meta.w,tex.y));\n float d=abs(w+(grain0.r-.5)*.311+(grain1.g-.5)*.275);\n float wet=d/(.058+.327*grain0.b+.113*grain1.a+.283*raise+.114*fall(age,2.));\n float edge=1.-smoothstep(.439,1.241,wet);\n float dotty=smoothstep(.529,.762,.611*grain1.x+.223*grain1.a+.166*grain0.g)*(1.-smoothstep(.23,1.,d));\n float mask=sat(edge+.7*dotty+.29*(1.-smoothstep(.07,.9,d)));\n float streak=grain(vec2(w*1.132+grain1.g*.025,tex.y*.21)).g;\n vec3 c=mix(vec3(.002,.006,.068),vec3(.015,.071,.661),.7*grain0.g+.162*streak);\n c+=vec3(.031,.092,.392)*streak*streak;\n c+=vec3(.47,.613,.992)*spp(smoothstep(.56,.86,grain1.b*.6+.4*grain1.w));\n c+=vec3(.21,.48,.96)*fall(1.-wet,.111)*streak;\n c*=.68+.32*shadow(worldP,vec3(0.,1.,0.));\n put(c,mask*front);\n}\n",
	"dust.frag": "#include \"shade\"\nvarying vec2 tex;\nvarying vec4 paint;\nvarying vec3 tags;\nvarying float alt;\nvoid main(){\n float r2=dot(tex,tex);\n if(r2>1.||paint.a<.0001||alt<-.04)discard;\n float t=tags.z,id=tags.y;\n vec3 c=paint.rgb;\n float alpha=paint.a;\n if(tags.x==1.){\n  vec2 q=rot(tex,id*17.+t*.51)+vec2(id);\n  float a=grain(q*.224+vec2(t*.036,id)).x;\n  float n=grain(q*.521+a*.17).b;\n  alpha*=smoothstep(.18,.77,a*.61+n*.41)*pow(1.-r2,1.91);\n  c*=.67+n*.53;\n }else if(tags.x==2.){\n  float glint=fall(length(tex+vec2(.27,-.38)),.36);\n  float rim=smoothstep(.23,.87,r2);\n  c*=.19+.31*rim+glint*2.63+.46*smoothstep(.12,.52,tex.y);\n  alpha*=(.48+rim*.42+glint*.39)*(1.-smoothstep(.62,1.,r2));\n }else{\n  c+=vec3(.65,.41,.19)*max(0.,1.-4.*r2);\n  alpha*=(1.-r2)*(1.-.39*t)*(.8+.2*sin(id*131.+t*9.));\n  c*=uGain;\n }\n put(c,sat(alpha));\n}\n",
	"dust.vert": "attribute vec4 origin,startV,style,hue;\nattribute vec3 dynamics;\nvarying vec2 tex;\nvarying vec4 paint;\nvarying vec3 tags;\nvarying float alt;\nvoid main(){\n float age=(uFrame-origin.w)/24.;\n float t=age/startV.w;\n if(t<0.||t>=1.){\n  gl_Position=vec4(-2.,-2.,-2.,1.);\n  return;\n }\n vec3 v=startV.xyz;\n float g=dynamics.x;\n float d=dynamics.y;\n float T=d<.002?age:(1.-exp(-d*age))/d;\n float y=origin.y+v.y*age-g*.5*age*age;\n float speedY=v.y-g*age;\n if(y<.0&&dynamics.z>.0){\n  float speed=sqrt(max(.0,v.y*v.y+2.*g*max(origin.y,0.)));\n  float dt=max(0.,age-(v.y+speed)/max(.00001,g));\n  speed*=dynamics.z;\n  y=speed*dt-.5*g*dt*dt;\n  speedY=speed-g*dt;\n }\n vec3 p=vec3(origin.x+v.x*T,y,origin.z+v.z*T);\n vec4 world=modelMatrix*vec4(p,1.);\n alt=p.y;\n vec4 center=viewMatrix*world;\n vec3 vel=(modelViewMatrix*vec4(v.x*exp(-age*d),speedY,v.z*exp(-age*d),0.)).xyz;\n vec2 dir=normalize(vel.xy+vec2(.0001));\n float r=style.x;\n float stretch=min(r*11.,length(vel.xy)*style.y);\n float fade=1.-smoothstep(.49,1.,t);\n float mode=style.z;\n if(mode==1.){\n  fade=smoothstep(.0,.121,t)*(1.-smoothstep(.11,1.,t));\n  dir=vec2(1.,0.);\n  r*=.43+t*.93;\n }else if(mode==2.){\n  r*=1.-.38*t;\n }else{\n  r*=.65+.35*fade;\n }\n if(mode!=1.&&y<0.)fade=0.;\n center.xy+=position.xy.x*dir*(r*uWorldScale+stretch)+position.y*vec2(-dir.y,dir.x)*r*uWorldScale;\n gl_Position=projectionMatrix*center;\n tex=position.xy;\n paint=vec4(hue.rgb,hue.w*fade);\n tags=vec3(mode,style.w,t);\n}\n",
	"fin.frag": "#include \"shade\"\nvarying vec3 localP,worldP,worldN;\nvarying vec2 tex;\nvoid main(){\n if(worldP.y<0.&&uReflecting>.5)discard;\n vec3 N=normalize(worldN),V=normalize(cameraPosition-worldP);\n if(dot(N,V)<0.)N=-N;\n float d=sat(tex.y);\n vec2 uv=localP.xz+localP.y*vec2(.731,.428);\n vec4 a=grain(vec2(uv.x*.173,uv.y*.814));\n vec4 g=grain(uv*1.049);\n float edge=p5(1.-sat(dot(N,V)));\n float ndl=dot(N,uSun);\n vec3 R=reflect(-V,N);\n float vein=fall(a.y+.192*g.z-.403,.017)*.228;\n float l=.089+.511*sat(d)+.49*sat(ndl)+.164*edge;\n l*=.64+.34*sat((N.y+N.z)*1.36);\n vec3 dark=vec3(.0003,.004,.061);\n vec3 c=mix(dark,vec3(.009,.118,1.539),l*l);\n c*=.416+.87*a.g;\n c+=vec3(.09,.341,1.07)*(.05+.89*d)*pow(sat(R.y),3.8);\n c+=vec3(.14,.207,.26)*fall(dot(N,normalize(vec3(.8,.5,-.5))),.161)*d;\n c+=vec3(.071,.167,.311)*(vein+.43*smoothstep(.671,.85,g.r)*g.a);\n c+=vec3(.318,.609,1.231)*(.085+.432*edge)*d;\n c+=vec3(.233,.427,.841)*sat(R.y)*.382*(1.-d*.42);\n c+=vec3(.44,.516,1.)*.081*smoothstep(.661,.818,g.b+g.a*.18);\n c+=vec3(1.64,2.59,3.41)*spot(R,uSun,.261);\n c+=vec3(.256,.649,1.)*fall(d-.931,.084)*smoothstep(.12,.79,dot(N,V));\n float line=1.-smoothstep(.006,.047,min(1.-tex.x,tex.x));\n c+=line*vec3(.18,.53,1.03)*(.13+.51*d);\n c*=.561+.439*shadow(worldP,N);\n put(c,1.);\n}\n",
	"flare.frag": "#include \"shade\"\nvarying vec2 tex;\nvarying vec3 worldP;\nuniform vec3 tint;\nuniform float strength,rays,spin;\nvoid main(){\n if(worldP.y<-.02&&uReflecting>.5)discard;\n vec2 p=rot(tex,spin);\n float d=length(p);\n float line=.12*fall(p.y,.012)*fall(p.x,.484)+.09*fall(p.x,.017)*fall(p.y,.245);\n float flare=(.02/(.019+254.*d*d)+.039*fall(d,.354)+.293*fall(d,.093))*strength;\n flare+=rays*line*strength;\n put(uGain*(tint*flare+max(0.,flare-1.)*vec3(.178,.185,.183))*(1.-smoothstep(.67,1.,d)),1.);\n}\n",
	"flare.vert": "varying vec2 tex;\nvarying vec3 worldP;\nvoid main(){\n vec4 pos=modelMatrix*vec4(0.,0.,0.,1.);\n worldP=pos.xyz;\n vec4 p=viewMatrix*pos;\n p.xy+=position.xy*length(modelMatrix[0].xyz);\n gl_Position=projectionMatrix*p;\n tex=position.xy;\n}\n",
	"jet.frag": "#include \"shade\"\nvarying vec3 worldP;\nvarying vec2 tex;\nvarying float turbulence;\nuniform float rise,phase,radius,peak,burst;\nvoid main(){\n vec3 N=normalize(cross(dFdx(worldP),dFdy(worldP)));\n vec3 V=normalize(cameraPosition-worldP);\n if(dot(V,N)<0.)N=-N;\n vec3 rp=relativePoint(worldP);\n vec2 uv=rp.xz+vec2(.09,.337)*rp.y;\n vec4 a=grain(uv*.681+vec2(.206,-.55)*(uTime+phase));\n vec4 b=grain(uv*1.637+vec2(.058,.218)*uTime+.126*a.gb);\n float g=.34*a.b+.33*b.y+.33*a.r;\n float dissolve=turbulence*.69+g*.31-.383*burst;\n if(dissolve<.106||rp.y<.0)discard;\n N=normalize(N+vec3(a.xy-.5,b.y-.5)*.49);\n float edge=pow(1.-sat(dot(N,V)),2.);\n float caustic=fall(turbulence-.473,.02)*.43+.84*fall(g-.569,.039);\n vec3 R=reflect(-V,N);\n float gap=pow(sat(.47+.46*R.y),3.);\n vec3 sky=mix(vec3(.083,.019,.027),vec3(.471,.167,.207),turbulence);\n vec3 col=sky*(.41+.72*g)+vec3(.152,.091,.144)*gap;\n col+=vec3(.818,.472,.52)*(edge*(.463+1.171*g)+.221*caustic*caustic);\n col+=vec3(1.75,1.21,1.242)*smoothstep(.629,.791,.59*g+.41*b.w);\n col+=vec3(.914,.611,.541)*(1.14*fall(tex.y,.106)+.44*fall(tex.y-.907,.103))*a.b;\n col+=vec3(2.98,2.338,1.661)*spot(R,uSun,.3);\n col+=vec3(.614,.432,.581)*spot(R,normalize(vec3(-.34,.267,.77)),.35);\n col*=uGain*mix(1.,.263,uReflecting);\n float alpha=sat(.064+.668*edge+.482*caustic+.228*turbulence+.211*gap);\n put(col,alpha*smoothstep(.008,.229,rise));\n}\n",
	"jet.vert": "uniform float rise,phase,radius,peak,burst;\nvarying vec3 worldP;\nvarying vec2 tex;\nvarying float turbulence;\nvoid main(){\n tex=uv;\n float phi=uv.x*TAU;\n float t=uv.y,age=uTime+phase;\n vec2 side=vec2(cos(phi),sin(phi));\n float q=grain(side*.104+vec2(age*.201,t*.517-age*.391)).x;\n float j=grain(side*.233+vec2(age*.164,t*1.216-age*.873)).b;\n float k=grain(side*.071+vec2(age*.236,t*.363-age*.271)).g;\n turbulence=.39*q+.37*j+.24*k;\n float current=sin(17.*t-age*13.+phase);\n float cap=sqrt(max(.0,1.-spp(smoothstep(.894,1.,t))));\n float flux=.579+.53*q+.199*j+.092*current;\n flux+=.593*exp(-t*12.)+.371*fall(t-.877,.123);\n flux+=.178*sin(4.*phi+phase+age*3.51+t*12.31)+burst*.317*sin(6.*phi+phase+t*7.);\n flux+=.209*fall(q-.773,.162)*sin(13.*phi+t*17.+phase);\n float r=radius*flux*cap*(.612+.389*rise);\n vec2 p=side*r;\n p+=vec2(sin(13.*t-3.5*age),cos(11.26*t+age*3.14))*.048*t;\n p+=vec2(sin(phase*2.1-age),.744)*t*t*burst*.61;\n float y=peak*t*rise-.031;\n y+=(.23*(q-.42)+.264*(k-.51)+.081*(j-.5))*sat(t*4.)*rise;\n vec3 pos=vec3(p.x,y,p.y);\n worldP=(modelMatrix*vec4(pos,1.)).xyz;\n gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);\n}\n",
	"lake.frag": "#include \"shade\"\n#include \"pond\"\nuniform highp sampler2D mirrorMap;\nuniform mat4 mirrorPV;\nvarying vec3 worldP,localP,waves;\nfloat ring(vec2 p,float n,float speed,float noise){\n float age=max(0.,n)/24.;\n float radius=speed*age;\n float d=length(p)-radius+noise*(.014+.039*age);\n float glint=fall(d,.014+.032*age)+fall(d,.036+.058*age)*.358+fall(d,.157)*.163;\n return glint*band(.0,.031,.337,1.233,age)*max(.04,1.-.467*age);\n}\nfloat foam(vec2 p,float age,float size,float n){\n float d=length(p);\n float dt=max(.0,age)/24.;\n float r=size*(.42+1.61*dt);\n float edge=fall(d-r+n*.179,.076+size*.093+.081*dt);\n return edge*band(.0,.041,.11,1.172,dt);\n}\nvoid main(){\n vec3 P=worldP,V=normalize(cameraPosition-P);\n vec2 p=localP.xz;\n float t=uTime;\n vec4 a=grain(p*vec2(.059,.227)+t*vec2(.009,.011));\n vec4 b=grain(p*vec2(.26,.631)+vec2(-.032,.041)*t+.031*a.rb);\n vec4 c=grain(p*vec2(.413,1.781)+vec2(.028,-.079)*t);\n float h=.544*a.r+.32*b.b+.136*c.y;\n vec2 w=vec2(a.b-.48,b.r-.5)+.63*(c.gb-.5)+.53*(b.gb-.5);\n vec3 ripple=disturb(p);\n vec3 N=normalize(vec3(.097*w.x-ripple.x*.543,1.,.193*w.y-ripple.y*.426));\n vec3 R=reflect(-V,N);\n float x=sat(dot(V,N));\n float fres=.094+.906*pow(1.-x,4.6);\n float dusk=1.-smoothstep(-15.27,4.36,localP.z+.731*(h-.5));\n float back=sat(.513+p.x*.030);\n vec3 high=mix(vec3(.146,.113,.211),vec3(.313,.211,.248),back);\n vec3 low=mix(vec3(.005,.004,.013),vec3(.012,.007,.018),back);\n vec3 col=mix(low,high,pow(dusk,1.41));\n col*=.634+.561*h+.526*w.y;\n col+=vec3(.039,.028,.058)*fres*(.511+.74*h);\n col+=vec3(.221,.138,.092)*spot(R,normalize(vec3(.661,.384,-.78)),.31)*(.433+.468*w.y);\n col+=vec3(.251,.147,.087)*spot(R,uSun,.22);\n vec4 proj=mirrorPV*vec4(P.x,0.,P.z,1.);\n vec2 uv=proj.xy/max(.001,proj.w)*.5+.5;\n uv+=N.xz*vec2(.159,.088)+.0081*(c.br-.5);\n vec4 refl=texture2D(mirrorMap,uv);\n float border=smoothstep(.0,.023,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));\n float mirror=sat(refl.a)*border*uIntegrated;\n col=col*(1.-.954*mirror)+refl.rgb*border*(.293+.964*fres);\n float turbulence=2.*a.r+.75*b.z+.45*c.g-1.52;\n float sonar=ring(p-first,uFrame-13.,6.22,turbulence)+ring(p-second,uFrame-42.,4.73,turbulence);\n float residue=0.,punch=0.;\n for(int i=0;i<7;i++){\n  vec2 d=p-pools[i].xy;\n  float age=uFrame-pools[i].z;\n  float end=uFrame-pools[i].w;\n  float pulse=band(.0,2.284,-pools[i].z+pools[i].w,pools[i].w-pools[i].z+7.,age);\n  float base=fall(length(d)-.267-.055*turbulence,.158);\n  residue+=pulse*(base*.573+.159*fall(length(d)-.517,.081))*smoothstep(.211,.887,h);\n  residue+=foam(d,age,.491,turbulence)+foam(d,end,.782,turbulence);\n  punch+=pulse*fall(length(d),.641);\n }\n float shock=foam(p-crash,uFrame-96.,1.977,turbulence);\n shock+=.78*foam(p-crash,uFrame-101.,1.483,turbulence);\n shock+=.41*foam(p-crash,uFrame-115.,1.14,turbulence);\n float froth=(residue+.89*shock)*smoothstep(.441,.793,.311*b.x+.141*c.w+.309*a.g+.237*c.b);\n vec3 glint=vec3(1.84,.946,.414)*(2.651*sonar*(.883+.288*turbulence)+.128*fall(abs(ripple.z),.021)*sonar);\n glint+=vec3(1.737,.881,.932)*froth*.779;\n glint+=vec3(.551,.143,.097)*(.123*punch+.076*shock);\n glint+=vec3(1.092,.831,.893)*pow(sat(dot(N,normalize(vec3(.041,.961,.337)))),39.)*min(.24,.439*abs(ripple.y));\n glint+=irradiance(P,N,V,.261,1.66)*.123;\n if(uIntegrated<.5){\n  float alpha=sat(length(glint)*2.414+fres*length(ripple)*3.814);\n  if(alpha<.011)discard;\n  put(glint/max(.018,alpha)*uGain,alpha);\n }else put(mix(col+glint*uGain,uHaze,smoothstep(31.,51.5,length(p))),1.);\n}\n",
	"lake.vert": "#include \"pond\"\nvarying vec3 worldP,localP;\nvarying vec3 waves;\nvoid main(){\n localP=position;\n waves=disturb(position.xz);\n localP.y=waves.z*uIntegrated+.007;\n worldP=(modelMatrix*vec4(localP,1.)).xyz;\n gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);\n}\n",
	"mesh.vert": "varying vec3 localP,worldP,worldN;\nvarying vec2 tex;\nvarying vec4 meta;\n#ifdef USE_ATTR\nattribute vec4 data;\n#endif\nvoid main(){\n tex=uv;\n localP=position;\n vec4 p=vec4(position,1.);\n vec3 n=normal;\n meta=vec4(1.);\n #ifdef USE_ATTR\n meta=data;\n #endif\n #ifdef USE_INSTANCING\n p=instanceMatrix*p;\n n=mat3(instanceMatrix)*n;\n #endif\n worldP=(modelMatrix*p).xyz;\n worldN=normalize(vec3(vec4(normalMatrix*n,0.)*viewMatrix));\n gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);\n}\n",
	"metal.frag": "#include \"shade\"\nvarying vec3 localP,worldP,worldN;\nvarying vec2 tex;\nvarying vec4 meta;\nuniform vec3 albedo,hot;\nuniform float rough,metalness,heat,wear,edgeGlow,cut,filigree;\nfloat medal(vec2 st){\n vec2 uv=fract(st)-.5;\n float q=length(uv);\n float a=atan(uv.y,uv.x);\n float petal=.186+.057*cos(6.*a);\n return fall(q-.418,.034)+.64*fall(q-.34,.018)+.92*fall(q-petal,.033)+.75*fall(q,.066);\n}\nvoid main(){\n if(uReflecting>.5&&worldP.y<-.014)discard;\n vec3 V=normalize(cameraPosition-worldP);\n vec3 N=normalize(worldN);\n if(dot(N,V)<0.)N=-N;\n vec3 coordP=localP;\n vec2 p=coordP.xy+coordP.z*vec2(.576,-.821);\n vec4 a=grain(p*.319),b=grain(p*1.47+vec2(.031));\n float patina=smoothstep(.53,.82,a.x*.57+b.b*.43)*wear;\n float grainH=dot(a,vec4(.32,.18,.14,.093))+.16*b.w+.11*b.y;\n float dull=clamp(.51+a.g*.51+b.w*.3,0.,1.6);\n vec3 base=albedo*mix(1.,dull-.16*patina,wear);\n base=mix(base,vec3(.044,.123,.101),patina*.58);\n float r=rough;\n float edge=edgeGlow;\n float ember=0.;\n float occlusion=1.;\n if(filigree>.01){\n  float phi=atan(localP.x,localP.z);\n  float h=localP.y;\n  vec4 bronze=grain(vec2(phi*.324,h*.372));\n  float age=smoothstep(.523,.776,.63*bronze.x+.37*a.g);\n  base=mix(base,vec3(.056,.121,.098),age*.846);\n  base*=.673+.52*b.b+.176*bronze.a;\n  r+=age*.081;\n  float scroll=medal(vec2(phi*42./TAU,(h-1.407)/.169))*band(1.414,1.425,1.57,1.58,h);\n  vec2 key=vec2(fract(phi*63./TAU),fract((h-.421)*7.18));\n  vec2 cell=abs(key-.5);\n  float lines=fall(max(cell.x,cell.y)-.359,.069)+fall(max(cell.x,cell.y)-.167,.071);\n  lines*=band(.43,.455,.684,.708,h);\n  float ridge=scroll+lines*.62;\n  grainH+=ridge*.72;\n  base*=.95+ridge*.47;\n  occlusion*=1.-.42*max(band(.382,.425,.71,.766,h),band(1.37,1.405,1.58,1.61,h));\n  occlusion*=.31+.69*smoothstep(.08,.27,h);\n }\n vec3 dx=dFdx(worldP),dy=dFdy(worldP);\n vec3 a1=cross(dy,N),a2=cross(N,dx);\n float det=dot(dx,a1);\n vec3 grad=sign(det)*(dFdx(grainH)*a1+dFdy(grainH)*a2);\n N=normalize(N-grad*(.00762*wear*uWorldScale/max(abs(det),1e-7)));\n r=clamp(r+wear*((a.g-.45)*.19+patina*.31),.105,.72);\n vec3 R=reflect(-V,N);\n float facing=sat(dot(V,N));\n float sun=shadow(worldP,N);\n vec3 F=mix(vec3(.047),base,metalness);\n float rim=p5(1.-facing);\n F+=rim*(1.-F);\n float ndl=sat(dot(uSun,N));\n vec3 sky=env(R,r);\n sky+=vec3(.214,.174,.144)*(.52+1.4*spot(R,normalize(vec3(.33,.24,1.)),.614));\n sky*=.66+.34*sun;\n vec3 baseLight=mix(uBounce,uSky,.44+.49*N.y)+uKey*ndl*sun;\n if(uStage==0.||uStage==4.){\n  float reflectShade=smoothstep(-.355,.692,R.y-.26*R.z);\n  sky*=.135+.92*reflectShade;\n  sky+=vec3(.682,.695,.695)*spot(R,normalize(vec3(-.716,.516,.238)),.283)*2.65;\n  sky+=vec3(.613,.416,.183)*spot(R,normalize(vec3(.891,.263,.758)),.216)*1.248;\n  sky+=vec3(.128,.183,.196)*fall(R.y-.293,.085)*(.44+grainH);\n }\n vec3 c=baseLight*base*(1.-metalness*.944)+F*sky*(1.-.57*r);\n if(uStage==0.)c*=.583;\n c+=spec(N,V,uSun,r)*F*ndl*uKey*sun*.25;\n c+=irradiance(worldP,N,V,r,1.8)*(.091+base*.731);\n c*=occlusion;\n #ifdef SPIKE\n float d=sat(-localP.y/2.05);\n float h=smoothstep(.85-heat*.43,1.01-heat*.091,d+a.r*.091-.046);\n ember=heat*(.009+5.86*h*h+.096*rim);\n #endif\n #ifdef LINK\n ember=meta.x*(.832+rim*1.61+grainH);\n #endif\n #ifdef DISC\n float q=length(localP.xy);\n float sheen=spot(R,normalize(vec3(-.31,.84,.7)),.143);\n c=vec3(.001,.001,.005)+vec3(.003,.001,.002)*(grainH+rim)+vec3(.061,.066,.107)*sheen+\n     vec3(.17,.135,.071)*fall(q-.746,.021);\n float ring=fall(q-.746,.012)+fall(q-.679,.0027)*.07;\n ember+=ring*(.82+.26*sin(atan(localP.x,localP.y)*72.));\n #endif\n #ifdef NEEDLE\n float shaft=R.y+.3*R.x;\n c*=.18+.82*smoothstep(-.18,.44,shaft);\n c+=vec3(.41,.47,.57)*(.04+1.7*rim)+vec3(.52,.73,.92)*spot(R,normalize(vec3(-.43,.15,.61)),.313);\n c+=vec3(2.28,2.395,2.64)*fall(shaft-.44,.118);\n c+=vec3(.68,.236,.271)*fall(R.x+.64,.127);\n #endif\n ember+=heat*cut+edge*(.68+.52*rim+.37*grainH);\n c+=hot*ember*vec3(1.,.713,.491)*uGain;\n c+=vec3(.86,.479,.13)*spp(max(0.,ember-2.))*.184*uGain;\n #ifdef BELL\n  c+=vec3(1.61,.956,.41)*spot(R,normalize(vec3(.746,.151,.691)),.252)*(.691+.32*grainH);\n  c+=vec3(.118,.139,.164)*spot(R,normalize(vec3(-.637,.26,.91)),.142);\n  c*=vec3(.749,.843,.837)*(.461+.532*smoothstep(.041,1.57,localP.y));\n  c*=mix(1.,.136,uReflecting);\n  if(relativePoint(worldP).y<-.026)discard;\n #endif\n put(fogged(c,worldP),1.);\n}\n",
	"pond": "uniform vec4 pools[7];\nconst vec2 crash=vec2(2.111,-.689);\nconst vec2 first=vec2(-.381,.147);\nconst vec2 second=vec2(1.25,-.24);\nvec3 wake(vec2 d,float f,float speed,float amplitude,float freq,float damp){\n float r=length(d);\n float t=max(.0,f/24.);\n float x=r-t*speed;\n float width=.47+t*.817;\n float k=smoothstep(.0,.051,t)*exp(-damp*t)*amplitude*fall(x+.36*width,width);\n float wave=cos(x*freq);\n float slope=-sin(x*freq)*freq;\n return k*vec3(d/max(.118,r)*slope,wave);\n}\nvec3 disturb(vec2 p){\n vec3 a=wake(p-first,uFrame-13.,6.22,.036,11.,1.97);\n a+=wake(p-second,uFrame-42.,4.73,.029,14.,1.814);\n a+=wake(p-crash,uFrame-96.1,3.81,.199,6.41,2.053);\n a+=wake(p-crash,uFrame-106.,2.799,.151,8.73,2.563);\n a+=wake(p-crash,uFrame-121.,1.894,.058,13.446,2.42);\n a+=wake(p-vec2(.42,.718),uFrame+3.,1.793,.016,23.,2.845);\n a+=wake(p-vec2(-.37,.996),uFrame+.72,1.593,.02,26.,3.16);\n for(int i=0;i<7;i++){\n  vec2 d=p-pools[i].xy;\n  float t=uFrame-pools[i].z;\n  float r=uFrame-pools[i].w;\n  a+=wake(d,t,1.873,.044,15.217,2.973);\n  a+=wake(d,r,2.147,.086,9.13,2.667);\n }\n return a;\n}\n",
	"ripple.frag": "#include \"shade\"\nvarying vec2 tex;\nvarying vec3 worldP;\nuniform float opacity,phase;\nvoid main(){\n float twinkle=.77+.43*sin(14.31*tex.y+uTime*21.414+phase);\n vec3 col=vec3(2.713,1.27,.451)*uGain*(twinkle+.291);\n put(col,opacity*band(0.,.09,.81,1.,tex.y));\n}\n",
	"scar.frag": "#include \"shade\"\nvarying vec2 tex;\nvarying vec3 worldP;\nvarying vec4 meta;\nuniform vec3 tint;\nuniform float intensity;\nvoid main(){\n float front=(uFrame-meta.x)/max(meta.y,.01);\n float t=tex.y,edge=abs(tex.x*2.-1.);\n float extra=meta.z;\n vec2 p=vec2(t*6.,tex.x);\n vec4 ash=grain(relativePoint(worldP).xz*.44+meta.w);\n float w=mix(.12,.98,pow(1.-t,.72))*(.62+ash.x*.83);\n float f=(1.-smoothstep(front-.059,front+.014,t));\n float core=1.-smoothstep(.097,.287,edge/max(.036,w*extra));\n float lip=1.-smoothstep(.256,.521,edge/max(.036,w*extra));\n float thin=fall(edge,.093*extra*w+.006);\n float fringe=(1.-smoothstep(.0,.93,edge))*(.32+.68*ash.y);\n float heat=max(0.,intensity*(.14+1.16*ash.r+.33*ash.a)*(.33+.67*smoothstep(.063,.38,ash.g)));\n float coal=(.09+.91*smoothstep(.256,.71,ash.z))*(.79+.52*ash.a);\n vec3 c=vec3(.006,.004,.005)+uGain*tint*(heat*(core*coal+thin*1.714+.161*fringe));\n c+=max(0.,heat*thin-1.32)*vec3(1.,1.,.714)*uGain;\n float alpha=sat(lip*1.51+fringe*min(1.,heat)*.31)*f;\n put(c,alpha);\n}\n",
	"seam.frag": "#include \"shade\"\nvarying vec2 tex;\nvarying vec3 worldP;\nuniform float power;\nvoid main(){\n float u=tex.x,v=tex.y;\n float edge=1.-abs(2.*u-1.);\n vec2 uv=vec2(v*7.13,u*.42);\n vec4 wet=grain(uv*.481+vec2(.0,uTime*.071));\n vec4 grain0=grain(vec2(uv.x*.651+wet.b*.019,uv.y*.143+uTime*.032));\n float wave=.62*grain0.g+.25*wet.r+.14*wet.a;\n float line=smoothstep(.66,.92,wave);\n float center=smoothstep(.24,.94,edge);\n float lip=fall(edge-.363,.054);\n vec3 col;\n if(uStage==2.){\n   col=mix(vec3(.009,.051,.034),vec3(.074,.733,.541),.25+.64*wave);\n   col+=vec3(.475,1.547,1.151)*(line*.63+lip*.62+center);\n   col*=(.62+.7*grain0.x)*(.45+.66*smoothstep(.0,.78,edge));\n }else{\n   vec3 a=vec3(.618,.183,1.46),b=vec3(.751,1.191,.184);\n   float l=smoothstep(.28,.73,.47*wet.z+.52*grain0.b+.183*sin(16.*v+uTime*.821));\n   col=mix(a,b,l);\n   col=mix(col,vec3(.898,.945,1.),.76*fall(l-.47,.173));\n   col*=.084+line*.752+lip*.533+wave*.473+center*1.19;\n   col+=vec3(.173,.173,.23)*grain0.x;\n }\n if(uIntegrated<.5){\n  float split=abs(u-.5+.048*(grain0.r-.5));\n  float wall=fall(split-.329,.068)+.315*fall(split-.236,.119);\n  float depth=.159+.89*wall+.27*wave+.144*line;\n  col*=depth*(uStage==2.?.97:.84);\n }\n float end=smoothstep(0.,.067,min(v,1.-v));\n put(col*power*uGain*end*mix(.211,1.,smoothstep(.0,.34,edge)),1.);\n}\n",
	"shade": "uniform mat4 uShadowPV;\nuniform highp sampler2D uShadowMap;\nuniform float uShadow,uShadowPixel;\nuniform vec2 uFog;\nfloat shadow(vec3 P,vec3 N){\n if(uShadow<.01)return 1.;\n vec4 clip=uShadowPV*vec4(P+N*.012,1.);\n vec3 s=clip.xyz/clip.w*.5+.5;\n vec2 off=abs(s.xy-.5);\n float edge=1.-smoothstep(.43,.5,max(off.x,off.y));\n if(edge<=0.||s.z<.0||s.z>1.)return 1.;\n float z=s.z-(.00019+.0005*(1.-sat(dot(N,uSun))));\n float acc=0.;\n float a=hash(gl_FragCoord.xy)*6.28;\n vec2 o=vec2(sin(a),cos(a))*uShadowPixel*.48;\n for(int i=0;i<12;i++){\n  acc+=step(z,texture2D(uShadowMap,s.xy+o*sqrt(float(i)+.65)).r);\n  o=mat2(-.7374,-.6755,.6755,-.7374)*o;\n }\n return 1.-(1.-acc/12.)*edge*uShadow;\n}\nvec3 fogged(vec3 c,vec3 P){\n if(uIntegrated<.5)return c;\n float v=length(cameraPosition-P);\n float fog=smoothstep(uFog.x,uFog.y,v);\n fog=mix(fog,1.,.87*smoothstep(1.,16.,-P.y));\n return mix(c,uHaze,fog);\n}\nfloat spot(vec3 R,vec3 L,float radius){\n vec3 v=R-L;\n return 1./spp(1.+dot(v,v)/spp(radius));\n}\nvec3 env(vec3 R, float r){\n vec3 sky=mix(uBounce,uSky,smoothstep(-.125,.51,R.y));\n vec3 l=normalize(vec3(uSun.x,.33,uSun.z));\n vec3 rim=normalize(vec3(-1.,.41,-.2));\n sky+=uKey*(.52*spot(R,l,.82+r*.3)+.8*spot(R,uSun,.4+r*.7));\n sky+=uKey*spot(R,uSun,.047+.29*r)*(3.7/(r+.16));\n sky+=uSky*(.16+1.8*spot(R,rim,.56)+.27*fall(R.y-.08,.095+r*.14));\n sky+=vec3(.159,.119,.083)*spot(R,normalize(vec3(.83,.5,.32)),.36+r*.45);\n return sky;\n}\nfloat spec(vec3 N,vec3 V,vec3 L,float rough){\n vec3 H=normalize(L+V);\n float NoH=sat(dot(N,H));\n float a2=spp(rough*rough);\n float d=NoH*NoH*(a2-1.)+1.;\n return a2/(d*d+.000006);\n}\nvec3 irradiance(vec3 P,vec3 N,vec3 V,float rough,float shine){\n vec3 sum=vec3(0);\n for(int i=0;i<12;i++){\n  vec4 s=uLights[i];\n  if(s.w<=0.)continue;\n  vec3 l=s.xyz-P;\n  float d2=dot(l,l);\n  float size=s.w*s.w;\n  vec3 L=l*inversesqrt(d2+.00001);\n  float att=size/(size+7.*d2)*sat(1.-d2/(size*5.));\n  float light=.22+.78*sat(dot(N,L));\n  light+=shine*sat(dot(N,L)+.13)*spec(N,V,L,max(.248,rough))*.21;\n  sum+=uEnergy[i]*(att*light);\n }\n return sum*uGain;\n}\nvoid put(vec3 col,float alpha){\n gl_FragColor=vec4(max(col,vec3(0.)),alpha);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n}\n",
	"shared": "uniform highp sampler2D uGrain;\nuniform float uFrame,uTime,uGain,uReflecting,uStage,uWorldScale;\nuniform mat4 uInverseRoot;\nuniform float uIntegrated;\nvec3 relativePoint(vec3 p){return (uInverseRoot*vec4(p,1.)).xyz;}\nuniform vec3 uSun,uKey,uSky,uBounce,uHaze;\nuniform vec4 uLights[12];\nuniform vec3 uEnergy[12];\nconst float TAU=6.28318530718;\nconst float PI=3.14159265359;\nfloat sat(float x){return clamp(x,0.,1.);}\nfloat spp(float x){return x*x;}\nfloat p5(float x){float t=x*x;return t*t*x;}\nfloat band(float a,float b,float c,float d,float t){return smoothstep(a,b,t)*(1.-smoothstep(c,d,t));}\nfloat fall(float x,float w){return exp(-spp(x/w));}\nfloat hash(vec2 p){\n vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));\n p3+=dot(p3,p3.yzx+33.33);\n return fract((p3.x+p3.y)*p3.z);\n}\nvec2 rot(vec2 p,float a){\n float s=sin(a),c=cos(a);\n return vec2(c*p.x-s*p.y,s*p.x+c*p.y);\n}\nvec4 grain(vec2 p){return texture2D(uGrain,p);}\nfloat fb(vec2 p){return grain(p*.097).r;}\nfloat grit(vec2 p){return grain(p*.23).a;}\nfloat noise2(vec2 p){\n vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);\n return texture2D(uGrain,(i+f+.5)/512.).a;\n}\nfloat warp(vec2 p){return noise2(p)*.56+noise2(p*2.3+7.)*.29+noise2(p*5.2-9.)*.15;}\n",
	"surge.frag": "#include \"shade\"\nvarying vec3 worldP;\nvarying vec2 tex;\nvarying vec4 tint;\nvarying vec3 tags;\nvoid main(){\n vec3 N=normalize(cross(dFdx(worldP),dFdy(worldP)));\n vec3 V=normalize(cameraPosition-worldP);\n float t=tags.x;\n vec2 uv=vec2(tex.x,tex.y*.63-.2*t)+tags.y;\n vec3 rp=relativePoint(worldP);\n vec4 g=grain(uv*.29+rp.xz*.059);\n vec4 foam=grain(uv*.711+g.xz*.078);\n float x=abs(tex.x*2.-1.);\n float f=.47*g.r+.18*foam.a+.24*foam.z+.11*g.y;\n float d=f-.181*x*x-.22*tex.y*tex.y-.381*t;\n if(d<.019||rp.y<.003)discard;\n float edge=1.-smoothstep(.024,.129,d);\n float a=(.49+.51*edge)*smoothstep(.016,.081,d)*(1.-smoothstep(.55,.99,t));\n float gloss=p5(1.-abs(dot(V,N)));\n float light=(.23+.55*g.y+.31*foam.r+.19*edge);\n vec3 c=tint.rgb*light;\n c+=vec3(.94,.99,1.37)*(gloss*.09+edge*.22+pow(sat(foam.b),6.)*2.32)*tags.z;\n c+=vec3(2.77,3.11,3.64)*spot(reflect(-V,N),uSun,.29);\n put(c,tint.a*a);\n}\n",
	"surge.vert": "attribute vec4 spring,jet,shape,liquid;\nvarying vec3 worldP;\nvarying vec2 tex;\nvarying vec4 tint;\nvarying vec3 tags;\nvoid main(){\n float id=shape.w;\n float t=(uFrame-spring.w)/24.;\n float age=t*shape.x;\n if(age<0.||age>1.){\n  gl_Position=vec4(-2.,-2.,-2.,1.);\n  return;\n }\n float x=uv.x*2.-1.,y=uv.y;\n float phase=11.28*id+3.*age;\n float flow=noise2(vec2(x*5.4+17.*id,age*2.21+y*.87));\n float crest=y*(.76+.14*sin(phase+x*7.)+.274*flow-.17*x*x);\n float radius=t*(.843+.157*flow)*(.197+.803*crest);\n float elevation=jet.y*4.*age*(1.-age)*crest;\n vec2 dir=normalize(jet.xz+vec2(.0001));\n vec2 side=vec2(-dir.y,dir.x);\n vec2 lon=jet.xz*radius+side*(x*shape.y*(.43+.79*y+.27*age));\n lon+=dir*shape.z*(flow-.46)*(.221+y);\n vec3 p=spring.xyz+vec3(lon.x,elevation-.037,lon.y);\n if(uStage==4.){\n  p.y-=spring.y*age*age*2.87;\n  p.y+=.187*jet.y*(flow-.47)*y;\n  p.xz+=.164*side*flow*sin(y*10.21+phase)*y;\n }\n worldP=(modelMatrix*vec4(p,1.)).xyz;\n tex=uv;\n tint=liquid;\n tags=vec3(age,id,jet.w);\n gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);\n}\n",
	"thread.frag": "#include \"shade\"\nvarying vec3 localP,worldP,worldN;\nvarying vec2 tex;\nuniform float twist,fade,whisker;\nvoid main(){\n if(worldP.y<0.&&uReflecting>.5)discard;\n vec3 V=normalize(cameraPosition-worldP);\n vec3 N=normalize(worldN);\n float x=tex.x,y=tex.y;\n float spin=(x*3.-y*twist-uTime*1.32);\n float thread=.5+.5*cos(TAU*spin);\n float line=pow(.5+.5*cos(TAU*(x*11.-y*twist*3.-uTime*.33)),6.);\n float grain0=grain(vec2(x,spin*.033)).g;\n float sheen=1.-sat(abs(dot(V,N)));\n vec3 c=mix(vec3(.381,.003,.026),vec3(2.69,.081,.237),.35+.65*thread);\n c+=vec3(1.97,.343,.459)*(sheen*.71+line*.262+thread*.19+grain0*.219);\n c+=vec3(1.32,.466,.499)*spp(thread)*grain0;\n c*=1.-.326*whisker;\n put(c*uGain,fade);\n}\n"
};

// source/iii/fx/math.mjs
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const up = V(0, 1, 0);
const right = V(1);
const front = V(0, 0, 1);
const tau = Math.PI * 2;
const rad = Math.PI / 180;
const sat = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (a, b, x) => sat((x - a) / (b - a));
function smooth(a, b, x) {
	const t = ramp(a, b, x);
	return t * t * (3 - 2 * t);
}
const windowed = (a, b, c, d, x) => smooth(a, b, x) * smooth(d, c, x);
const bell = (t, w = 1) => Math.exp(-t * t / (w * w));
const kick = (x, d = 4) => x < 0 ? 0 : Math.exp(-x / d);
const polar = (r, a, y = 0) => V(r * Math.sin(a), y, r * Math.cos(a));
const mix = (a, b, t) => a.clone().lerp(b, t);
function seed(n = 1117) {
	let s = n >>> 0;
	return () => {
		s = Math.imul(s, 1664525) + 0x3c6ef35f >>> 0;
		return s / 4294967296;
	};
}
function keys(f, points, soft = 1) {
	for (let i = 1; i < points.length; i++) if (f <= points[i][0]) {
		const [s, a] = points[i - 1], [e, b] = points[i], t = ramp(s, e, f);
		return lerp(a, b, lerp(t, t * t * (3 - 2 * t), soft));
	}
	return points[points.length - 1][1];
}
function cat(a, b, c, d, t) {
	const t2 = t * t, t3 = t2 * t;
	return b + (c - a) * t * .5 + (a - 2.5 * b + 2 * c - .5 * d) * t2 + (.5 * (d - a) + 1.5 * (b - c)) * t3;
}
function spline(points, x, out = V()) {
	const k = sat(x) * (points.length - 1), i = Math.min(points.length - 2, Math.floor(k)), t = k - i;
	const a = points[i - 1] || points[i], b = points[i], c = points[i + 1], d = points[i + 2] || c;
	return out.set(cat(a.x, b.x, c.x, d.x, t), cat(a.y, b.y, c.y, d.y, t), cat(a.z, b.z, c.z, d.z, t));
}
function calibrate({ view: [width, angle, fov, height] }) {
	const a = angle * rad, si = Math.sin(a), co = Math.cos(a), dist = width * 9 / 32 / Math.tan(fov * rad * .5);
	function at(u, v, y = 0) {
		const k = (v - .5) * width * 9 / 16 / dist;
		const z = (k * (dist - (y - height) * si) + (y - height) * co) / (si + k * co);
		return V((u - .5) * width * (1 - ((y - height) * si + z * co) / dist), y, z);
	}
	return {
		width,
		angle: a,
		dist,
		fov,
		height,
		at
	};
}

// source/iii/fx/grain.mjs
function makeGrain(size = 512) {
	const r = seed(611), raw = new Uint8Array(size * size * 4), field = new Float32Array(size * size * 3);
	for (let i = 0; i < raw.length; i++) raw[i] = r() * 256;
	for (let octave = 0; octave < 7; octave++) {
		const step = 1 << 6 - octave, n = size / step;
		for (let y = 0; y < size; y++) {
			const j = y / step | 0, fy = y / step - j, b = fy * fy * (3 - 2 * fy), p = j * n, q = (j + 1) % n * n;
			for (let x = 0; x < size; x++) {
				const i = x / step | 0, fx = x / step - i, a = fx * fx * (3 - 2 * fx), k = (i + 1) % n;
				const idx = (x + y * size) * 3;
				for (let c = 0; c < 3; c++) {
					const v = lerp(lerp(raw[(p + i) * 4 + c], raw[(p + k) * 4 + c], a), lerp(raw[(q + i) * 4 + c], raw[(q + k) * 4 + c], a), b) - 127.5;
					field[idx + c] += (c === 1 ? Math.abs(v) - 46 : v) * (.49 - .036 * octave);
				}
			}
		}
	}
	for (let i = 0; i < size * size; i++) for (let j = 0; j < 3; j++) raw[4 * i + j] = Math.max(0, Math.min(255, 127.5 + field[i * 3 + j] * (j === 1 ? 1.7 : 1)));
	const tex = new T.DataTexture(raw, size, size);
	tex.generateMipmaps = true;
	tex.magFilter = T.LinearFilter;
	tex.minFilter = T.LinearMipmapLinearFilter;
	tex.wrapS = tex.wrapT = T.RepeatWrapping;
	tex.anisotropy = 4;
	tex.needsUpdate = true;
	return tex;
}

// source/iii/fx/core.mjs
const uni = (value) => ({ value });
function attribute(g, k, values, count = 3, instanced = false) {
	const A = instanced ? T.InstancedBufferAttribute : T.BufferAttribute;
	g.setAttribute(k, new A(values instanceof Float32Array ? values : new Float32Array(values), count));
	return g;
}
function instances(fx, base, rows, layout, lifetime) {
	const g = new T.InstancedBufferGeometry();
	g.index = base.index;
	for (const [k, a] of Object.entries(base.attributes)) g.setAttribute(k, a);
	const last = fx.spec.sourceStart + fx.spec.count;
	const bins = Array.from({ length: last + 1 }, () => []);
	const stride = rows[0].length;
	const values = new Float32Array(rows.length * stride);
	for (let i = 0; i < rows.length; i++) {
		const row = rows[i];
		values.set(row, i * stride);
		const start = Math.max(0, Math.floor(row[3] - .001));
		const end = Math.min(last, Math.floor(row[3] + lifetime(row) * fx.spec.rate + .001));
		for (let frame = start; frame <= end; frame++) bins[frame].push(i);
	}
	const indices = bins.map((list) => new Uint32Array(list));
	const capacity = Math.max(1, ...indices.map((list) => list.length));
	const buffer = new T.InstancedInterleavedBuffer(new Float32Array(stride * capacity), stride);
	buffer.setUsage(T.DynamicDrawUsage);
	let offset = 0, previous = -1;
	for (const [name, width] of layout) {
		g.setAttribute(name, new T.InterleavedBufferAttribute(buffer, width, offset));
		offset += width;
	}
	fx.on((f) => {
		const frame = Math.floor(f);
		if (previous === frame) return;
		previous = frame;
		const visible = indices[frame];
		g.instanceCount = visible.length;
		let dest = 0;
		for (let j = 0; j < visible.length; j++) {
			const start = visible[j] * stride;
			for (let k = 0; k < stride; k++) buffer.array[dest++] = values[start + k];
		}
		if (!dest) return;
		buffer.clearUpdateRanges();
		buffer.addUpdateRange(0, dest);
		buffer.needsUpdate = true;
	});
	return g;
}
const group = (parent, name = "") => {
	const g = new T.Group();
	g.name = name;
	parent.add(g);
	return g;
};
const palette = [
	[
		[
			.54,
			.68,
			-.88
		],
		[
			.87,
			.97,
			1.19
		],
		[
			.164,
			.213,
			.276
		],
		[
			.052,
			.043,
			.037
		],
		[
			.119,
			.163,
			.209
		],
		[19, 39]
	],
	[
		[
			-.69,
			.78,
			-.45
		],
		[
			1.97,
			1.812,
			1.62
		],
		[
			.522,
			.654,
			.902
		],
		[
			.72,
			.647,
			.52
		],
		[
			1.28,
			1.45,
			1.76
		],
		[30, 58]
	],
	[
		[
			-.64,
			.72,
			-.93
		],
		[
			.335,
			.512,
			.528
		],
		[
			.069,
			.124,
			.133
		],
		[
			.021,
			.028,
			.027
		],
		[
			.039,
			.074,
			.081
		],
		[19, 43]
	],
	[
		[
			.49,
			.63,
			-.73
		],
		[
			.776,
			.836,
			.85
		],
		[
			.33,
			.385,
			.437
		],
		[
			.136,
			.14,
			.154
		],
		[
			.409,
			.475,
			.512
		],
		[19, 43]
	],
	[
		[
			.76,
			.44,
			-.65
		],
		[
			1.35,
			.923,
			.637
		],
		[
			.473,
			.332,
			.385
		],
		[
			.09,
			.063,
			.091
		],
		[
			.401,
			.287,
			.373
		],
		[24, 62]
	]
];
function kit(spec, opt = {}) {
	const root = new T.Group(), bin = /* @__PURE__ */ new Set(), tick = [], markers = [];
	root.name = spec.title;
	root.scale.setScalar(opt.scale ?? 1);
	const lights = Array.from({ length: 12 }, () => new T.Vector4(0, 0, 0, 0)), energy = lights.map(() => V());
	const grain = opt.grain ?? makeGrain();
	if (!opt.grain) bin.add(grain);
	const [sun, key, sky, bounce, haze, fog] = palette[spec.index];
	const u = {
		uIntegrated: uni(0),
		uFrame: uni(0),
		uTime: uni(0),
		uStage: uni(spec.index),
		uGrain: uni(grain),
		uGain: uni(opt.intensity ?? 1),
		uSun: uni(V(...sun).normalize()),
		uKey: uni(V(...key)),
		uSky: uni(V(...sky)),
		uBounce: uni(V(...bounce)),
		uHaze: uni(V(...haze)),
		uFog: uni(new T.Vector2(...fog)),
		uWorldScale: uni(1),
		uInverseRoot: uni(new T.Matrix4()),
		uReflecting: uni(0),
		uLights: uni(lights),
		uEnergy: uni(energy),
		uShadow: uni(0),
		uShadowPV: uni(new T.Matrix4()),
		uShadowMap: uni(null),
		uShadowPixel: uni(1 / 2048)
	};
	const defs = {
		...shaders_default,
		...opt.shaders
	};
	function shader(name) {
		if (!defs[name]) throw Error("Missing shader " + name);
		const include = (src) => src.replace(/#include "([\w.-]+)"/g, (_, key) => include(defs[key]));
		return shaders_default.shared + "\n" + include(defs[name]);
	}
	function material(vert, frag, params = {}, mode = "solid", defines = {}) {
		const uniforms = { ...u };
		for (const [k, v] of Object.entries(params)) uniforms[k] = uni(v);
		const mat = new T.ShaderMaterial({
			vertexShader: shader(vert),
			fragmentShader: shader(frag),
			defines,
			uniforms,
			side: T.DoubleSide,
			transparent: mode !== "solid",
			depthWrite: mode === "solid" || mode === "glass",
			blending: mode === "add" ? T.CustomBlending : T.NormalBlending,
			blendSrc: T.SrcAlphaFactor,
			blendDst: T.OneFactor,
			blendSrcAlpha: T.ZeroFactor,
			blendDstAlpha: T.OneFactor,
			forceSinglePass: true,
			toneMapped: false
		});
		mat.name = frag;
		bin.add(mat);
		return mat;
	}
	function attach(o, parent = root, order = 0, cast = !o.material.transparent, reflect = true) {
		o.frustumCulled = false;
		o.renderOrder = order;
		o.u = o.material.uniforms;
		o.name = o.material.name;
		if (cast) o.layers.enable(1);
		if (reflect) o.layers.enable(2);
		bin.add(o.geometry);
		if (o.isInstancedMesh) bin.add(o);
		parent.add(o);
		return o;
	}
	function mesh(geo, mat, ...opts) {
		return attach(new T.Mesh(geo, mat), ...opts);
	}
	function draw(geo, vert, frag, params = {}, mode = "solid", opts = {}) {
		return mesh(geo, material(vert, frag, params, mode, opts.defines), opts.parent, opts.order, opts.cast, opts.reflect);
	}
	function lamp(i, point, r, c, gain = 1) {
		const p = point.clone().applyMatrix4(root.matrixWorld);
		lights[i].set(p.x, p.y, p.z, r * u.uWorldScale.value);
		energy[i].set(...c).multiplyScalar(gain);
	}
	function on(fn) {
		tick.push(fn);
		return fn;
	}
	function hit(frame, kind, point, radius) {
		const mark = {
			time: (frame - spec.sourceStart) / spec.rate,
			kind,
			position: point.clone(),
			radius
		};
		markers.push(mark);
		return mark;
	}
	return {
		spec,
		root,
		bin,
		displaceWater: opt.displaceWater ?? false,
		mesh,
		draw,
		material,
		attach,
		on,
		lamp,
		hit,
		markers,
		u,
		view: calibrate(spec),
		rng: seed(opt.seed ?? 3013 + spec.index * 909),
		time: 0,
		frame: spec.sourceStart,
		seek(t) {
			if (!Number.isFinite(t)) throw new RangeError("Time must be finite");
			const sec = Math.max(0, Math.min(spec.duration, t));
			this.frame = u.uFrame.value = spec.sourceStart + sec * spec.rate;
			this.time = u.uTime.value = sec;
			root.updateWorldMatrix(true, false);
			u.uInverseRoot.value.copy(root.matrixWorld).invert();
			const m = root.matrixWorld.elements;
			u.uWorldScale.value = Math.hypot(m[0], m[1], m[2]);
			for (const l of lights) l.w = 0;
			for (const fn of tick) fn(this.frame, sec);
			return this;
		},
		update(dt) {
			return this.seek(this.time + dt);
		},
		dispose() {
			root.removeFromParent();
			for (const o of bin) o.dispose();
			bin.clear();
			root.clear();
			tick.length = 0;
		}
	};
}

// source/iii/fx/catalog.mjs
const entries = [
	[
		"crownfall",
		"Crownfall",
		"Rain court",
		120,
		0,
		65,
		1.048,
		[
			0,
			16,
			36,
			79,
			84
		],
		[
			16,
			29,
			36,
			39,
			45,
			50,
			54,
			79,
			84,
			97
		],
		[
			14.6,
			36,
			31,
			1.09
		],
		[
			1,
			.32,
			.061
		]
	],
	[
		"razor-noon",
		"Razor Noon",
		"White basin",
		120,
		0,
		109,
		.945,
		[
			0,
			22,
			41,
			59,
			77
		],
		[
			10,
			22,
			30,
			35,
			41,
			49,
			52,
			59,
			77,
			112
		],
		[
			15,
			24,
			28,
			.29
		],
		[
			.11,
			.32,
			1
		]
	],
	[
		"slipstitch",
		"Slipstitch",
		"The nacre vault",
		102,
		18,
		70,
		.965,
		[
			18,
			32,
			42,
			61,
			87
		],
		[
			19,
			31,
			33,
			42,
			45,
			47,
			49,
			51,
			54,
			56,
			58,
			61,
			87,
			94,
			97
		],
		[
			14.35,
			24,
			31,
			.59
		],
		[
			1,
			.035,
			.16
		]
	],
	[
		"split-second",
		"Split Second",
		"The crossing",
		120,
		0,
		48,
		1.021,
		[
			0,
			22,
			48,
			60,
			84
		],
		[
			10,
			24,
			37,
			42,
			47,
			59,
			68,
			72,
			76,
			80,
			85,
			91,
			103
		],
		[
			14.9,
			25,
			32,
			.69
		],
		[
			.68,
			1,
			.232
		]
	],
	[
		"afterbell",
		"Afterbell",
		"Vesper lake",
		162,
		0,
		70,
		1.012,
		[
			0,
			13,
			42,
			81,
			98
		],
		[
			13,
			25,
			42,
			47,
			56,
			81,
			98,
			103,
			112
		],
		[
			14.45,
			23,
			29,
			.83
		],
		[
			1,
			.573,
			.245
		]
	]
];
const catalog = entries.map(([id, title, level, count, sourceStart, still, volume, beats, hits, view, color], index) => {
	const seconds = (frame) => (frame - sourceStart) / 24;
	return {
		id,
		title,
		level,
		index,
		rate: 24,
		count,
		sourceStart,
		duration: count / 24,
		hero: seconds(still),
		volume,
		cadence: beats.map(seconds),
		accents: hits.map(seconds),
		view,
		color
	};
});
function describe(id) {
	const s = typeof id === "number" ? catalog[id] : catalog.find((x) => x.id === id);
	if (!s) throw new RangeError("Unknown attack " + id);
	return s;
}

// source/iii/fx/geometry.mjs
function bake(g, p, rotation, scale) {
	if (scale) g.scale(...scale);
	if (rotation?.isQuaternion) g.applyQuaternion(rotation);
	else if (rotation) g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)));
	if (p) g.translate(p.x, p.y, p.z);
	return g;
}
function batch(geos) {
	if (!geos.length) throw Error("Empty batch");
	const g = new T.BufferGeometry();
	const count = geos.reduce((n, o) => n + o.attributes.position.count, 0);
	const size = geos.reduce((n, o) => n + (o.index?.count ?? o.attributes.position.count), 0);
	const indices = count > 65535 ? new Uint32Array(size) : new Uint16Array(size);
	const pairs = Object.entries(geos[0].attributes);
	for (const [key, src] of pairs) {
		const array = new src.array.constructor(count * src.itemSize);
		g.setAttribute(key, new T.BufferAttribute(array, src.itemSize, src.normalized));
	}
	let v = 0, p = 0;
	for (const part of geos) {
		for (const [key, src] of pairs) g.attributes[key].array.set(part.attributes[key].array, v * src.itemSize);
		if (part.index) for (const index of part.index.array) indices[p++] = v + index;
		else for (let i = 0; i < part.attributes.position.count; i++) indices[p++] = v + i;
		v += part.attributes.position.count;
		part.dispose();
	}
	g.setIndex(new T.BufferAttribute(indices, 1));
	return g;
}
function revolve(profile, steps = 72, start = 0, length = tau) {
	return new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), steps, start, length);
}
function torus(r, t, y = 0, start = 0, length = tau, steps = 64, sides = 8) {
	const g = new T.TorusGeometry(r, t, sides, steps, length);
	g.rotateX(Math.PI * .5);
	g.rotateY(Math.PI * .5 + start - length);
	g.translate(0, y, 0);
	return g;
}
function wire(points, r, steps = points.length * 2, sides = 6, loop = false) {
	return new T.TubeGeometry(new T.CatmullRomCurve3(points, loop), steps, r, sides, loop);
}
function oval(rx, ry, t = .024, n = 28, sides = 8) {
	return wire(Array.from({ length: n }, (_, i) => V(rx * Math.cos(i * tau / n), ry * Math.sin(i * tau / n), 0)), t, n, sides, true);
}
function grid(cols, rows, fn, noNormal = false) {
	const p = [], uv = [], ix = [], data = [];
	for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) {
		const u = x / cols, v = y / rows;
		const a = fn(u, v, x, y, data);
		p.push(a.x, a.y, a.z);
		uv.push(u, v);
		const k = y * (cols + 1) + x;
		if (x && y) ix.push(k - cols - 2, k - cols - 1, k - 1, k - cols - 1, k, k - 1);
	}
	const g = new T.BufferGeometry();
	attribute(g, "position", p);
	attribute(g, "uv", uv, 2);
	if (data.length) attribute(g, "data", data, 4);
	g.setIndex(ix);
	if (!noNormal) g.computeVertexNormals();
	return g;
}
function ribbon(fx, points, rows = 1) {
	const g = grid(rows, points, () => V(), true);
	const p = g.getAttribute("position");
	p.setUsage(T.DynamicDrawUsage);
	const dst = V();
	function set(fn) {
		for (let k = 0; k <= points; k++) for (let j = 0; j <= rows; j++) {
			const v = fn(k / points, j / rows, dst, k, j);
			p.setXYZ(k * (rows + 1) + j, v.x, v.y, v.z);
		}
		p.needsUpdate = true;
	}
	fx.bin.add(g);
	return {
		g,
		set
	};
}
function strand(fx, count, sides = 8) {
	const { g, set } = ribbon(fx, count, sides);
	const path = Array.from({ length: count + 1 }, () => V()), radii = new Float32Array(count + 1);
	const normal = V(), side = V(), t = V();
	function bend(fn, width) {
		for (let i = 0; i <= count; i++) {
			const a = fn(i / count, path[i], i);
			if (a && a !== path[i]) path[i].copy(a);
			radii[i] = typeof width === "function" ? width(i / count, i) : width;
		}
		set((s, u, out, i, j) => {
			if (j === 0) {
				t.subVectors(path[Math.min(count, i + 1)], path[Math.max(0, i - 1)]).normalize();
				if (i === 0) normal.copy(Math.abs(t.y) > .95 ? right : up);
				side.crossVectors(t, normal).normalize();
				normal.crossVectors(side, t).normalize();
			}
			return out.copy(path[i]).addScaledVector(normal, radii[i] * Math.cos(u * tau)).addScaledVector(side, radii[i] * Math.sin(u * tau));
		});
		g.computeVertexNormals();
	}
	return {
		g,
		bend,
		path
	};
}
const finish = {
	bronze: [
		[
			.52,
			.261,
			.105
		],
		.302,
		.89
	],
	gold: [
		[
			.942,
			.587,
			.236
		],
		.216,
		.91
	],
	iron: [
		[
			.112,
			.078,
			.058
		],
		.34,
		.79
	],
	silver: [
		[
			.773,
			.812,
			.89
		],
		.162,
		.94
	],
	dark: [
		[
			.025,
			.019,
			.031
		],
		.207,
		.8
	],
	copper: [
		[
			.64,
			.232,
			.091
		],
		.299,
		.85
	],
	pearl: [
		[
			.38,
			.41,
			.45
		],
		.17,
		.76
	]
};
function metal(fx, parent, g, type = "bronze", opt = {}) {
	const [c, rough, metalness] = Array.isArray(type) ? type : finish[type];
	return fx.draw(g, "mesh.vert", "metal.frag", {
		albedo: V(...c),
		rough,
		metalness,
		heat: 0,
		hot: V(...opt.hot ?? [
			1,
			.267,
			.031
		]),
		wear: opt.wear ?? 1,
		edgeGlow: opt.glow ?? 0,
		cut: opt.cut ?? 0,
		filigree: opt.filigree ?? 0
	}, "solid", {
		parent,
		defines: opt.defines,
		cast: opt.cast
	});
}
function arcBand(a, b, inner, outer, y0, y1, steps = 36) {
	const bevel = Math.min(.025, (outer - inner) * .31, (y1 - y0) * .32);
	return batch([revolve([
		[inner + bevel, y0],
		[outer - bevel, y0],
		[outer, y0 + bevel],
		[outer, y1 - bevel],
		[outer - bevel, y1],
		[inner + bevel, y1],
		[inner, y1 - bevel],
		[inner, y0 + bevel],
		[inner + bevel, y0]
	], steps, a, b - a), ...[a, b].map((angle) => bake(new T.BoxGeometry(outer - inner - .011, y1 - y0 - .011, .008), polar((inner + outer) * .5, angle, (y0 + y1) * .5), [
		0,
		angle,
		0
	]))]);
}

// source/iii/fx/surge.mjs
function surge(fx, n = 301) {
	const r = seed(n), arr = [];
	function arc(p, start, velocity, height, width, color, opacity = .946, detail = 1, gravity = 18.72) {
		const duration = Math.sqrt(8 * height / gravity);
		arr.push([
			p.x,
			p.y,
			p.z,
			start,
			velocity.x,
			height,
			velocity.z,
			detail,
			1 / duration,
			width,
			width * .94,
			r(),
			...color,
			opacity
		]);
	}
	function build() {
		if (!arr.length) return;
		const g = instances(fx, grid(11, 10, () => V(), true), arr, [
			["spring", 4],
			["jet", 4],
			["shape", 4],
			["liquid", 4]
		], (row) => 1 / row[8]);
		fx.draw(g, "surge.vert", "surge.frag", {}, "blend", { order: 9 });
	}
	return {
		arc,
		build
	};
}

// source/iii/fx/particles.mjs
const amber = [
	1,
	.313,
	.046
];
const cream = [
	1,
	.607,
	.252
];
const magenta = [
	1,
	.04,
	.148
];
const mint = [
	.081,
	1,
	.69
];
function flare(fx, color = cream, rays = .6, spin = 0, occlude = true) {
	const m = fx.draw(new T.PlaneGeometry(2, 2), "flare.vert", "flare.frag", {
		strength: 0,
		rays,
		spin,
		tint: V(...color)
	}, "add", { order: 24 });
	m.material.depthTest = occlude;
	return function(p, amplitude, radius) {
		m.visible = amplitude > 1e-4;
		if (!m.visible) return;
		m.position.copy(p);
		m.scale.setScalar(radius);
		m.u.strength.value = amplitude;
	};
}
function spray(fx, n = 571) {
	const r = seed(n), items = [
		[],
		[],
		[]
	], rocks = [];
	function point(kind, start, life, p, v, size, color, gain, gravity = 15, drag = .46, bounce = 0, stretch = .009) {
		items[kind].push([
			p.x,
			p.y,
			p.z,
			start,
			v.x,
			v.y,
			v.z,
			life,
			size,
			stretch,
			kind,
			r(),
			...color,
			gain,
			gravity,
			drag,
			bounce
		]);
	}
	function burst(p, start, count, opt = {}) {
		const { mode = 0, tint = cream, power = 2.1, delay = 1.53, spread = .1, life = .62, speed = 4.26, rise = 5, size = .019, g = 14, drag = .39, bounce = mode === 0 ? .27 : 0, stretch = mode === 0 ? .011 : .002, direction, along, wind = V() } = opt;
		for (let i = 0; i < count; i++) {
			const a = r() * tau, rr = r(), q = polar(spread * r(), a, r() * .02).add(p);
			if (along) q.addScaledVector(along, r() - .5);
			const v = polar(speed * (.22 + .78 * r()), a, rise * (.14 + .88 * r())).add(wind);
			if (direction) v.addScaledVector(direction, r() * .9 + .16);
			const color = tint.map((c) => c * (.69 + .37 * r()));
			if (mode === 0) color[1] *= .625 + .57 * r();
			const mag = mode === 0 ? power * (.31 + 1.63 * r()) : 1;
			point(mode, start + delay * r(), life * (.56 + r() * .73), q, v, size * (.38 + rr * rr * .94), color.map((x) => x * mag), mode === 0 ? 1 : power, g, drag, bounce, stretch);
		}
	}
	function haze(p, start, count = 16, opt = {}) {
		burst(p, start, count, {
			mode: 1,
			delay: 6,
			life: 1.17,
			tint: [
				.29,
				.26,
				.244
			],
			size: 1.12,
			power: .33,
			speed: .96,
			rise: 1.06,
			spread: .18,
			drag: .82,
			g: .36,
			stretch: 0,
			...opt
		});
	}
	function chips(p, start, count, opt = {}) {
		const { spread = .153, speed = 4.15, rise = 5.51, delay = 1.71, size = .138, life = 2.5, wind = V(), gravity = 16.8, ground = 0 } = opt;
		for (let i = 0; i < count; i++) {
			const a = r() * tau, rad = size * (.163 + .96 * r() ** 3);
			const pos = polar(r() * spread, a, rad * .36).add(p);
			const v = polar(speed * (.17 + r() * .9), a, rise * (.24 + .78 * r())).add(wind);
			const spin = V((r() - .5) * 13, r() * 11, r() * 12);
			rocks.push({
				pos,
				v,
				born: start + r() * delay,
				life: life * (.82 + r() * .4),
				scale: V(rad, rad * (.31 + .62 * r()), rad * (.41 + .89 * r())),
				spin,
				gravity,
				ground
			});
		}
	}
	function build(rockColor = [
		.099,
		.084,
		.079
	], gloss = .41) {
		for (const [i, arr] of items.entries()) {
			if (!arr.length) continue;
			const g = instances(fx, new T.PlaneGeometry(2, 2), arr, [
				["origin", 4],
				["startV", 4],
				["style", 4],
				["hue", 4],
				["dynamics", 3]
			], (row) => row[7]);
			fx.draw(g, "dust.vert", "dust.frag", {}, i === 0 ? "add" : "blend", {
				order: i === 0 ? 21 : i === 1 ? 10 : 17,
				reflect: i !== 1
			});
		}
		if (!rocks.length) return;
		const m = fx.material("mesh.vert", "metal.frag", {
			albedo: V(...rockColor),
			rough: .713,
			metalness: gloss,
			heat: 0,
			edgeGlow: 0,
			cut: 0,
			filigree: 0,
			hot: V(1, .25, .012),
			wear: 1
		});
		const g = new T.IcosahedronGeometry(1, 1);
		const verts = g.attributes.position;
		for (let i = 0; i < verts.count; i++) {
			const x = verts.getX(i), y = verts.getY(i), z = verts.getZ(i);
			const radius = .887 + .188 * Math.cos(x * 13.32 + y * 23.12 + z * 8.27);
			verts.setXYZ(i, x * radius + .34 * y, Math.min(.62, y * radius), z * radius * .715 - .21 * x);
		}
		g.computeVertexNormals();
		const o = fx.attach(new T.InstancedMesh(g, m, rocks.length));
		o.instanceMatrix.setUsage(T.DynamicDrawUsage);
		const obj = new T.Object3D();
		fx.on((f) => {
			let k = 0;
			for (const a of rocks) {
				const t = (f - a.born) / 24;
				if (t < 0 || t > a.life) continue;
				const floor = a.ground + a.scale.y * .81, g = a.gravity, v = a.v;
				let height = Math.max(0, a.pos.y - floor), s = t, flight = 0, gain = 1, vy = v.y;
				for (let j = 0; j < 4; j++) {
					const h = (vy + Math.sqrt(vy * vy + 2 * g * height)) / g;
					if (s < h) {
						flight += s * gain;
						height = Math.max(0, height + s * (vy - .5 * g * s));
						break;
					}
					s -= h;
					flight += h * gain;
					vy = (g * h - vy) * .325;
					gain *= .51;
					height = 0;
				}
				const d = (1 - Math.exp(-.385 * flight)) / .385;
				obj.position.set(a.pos.x + v.x * d, floor + height, a.pos.z + v.z * d);
				obj.rotation.set(a.spin.x * d, a.spin.y * d, a.spin.z * d);
				obj.scale.copy(a.scale).multiplyScalar(ramp(a.life, a.life - .185, t));
				obj.updateMatrix();
				o.setMatrixAt(k++, obj.matrix);
			}
			o.count = k;
			o.instanceMatrix.needsUpdate = true;
		});
	}
	return {
		point,
		burst,
		haze,
		chips,
		build
	};
}

// source/iii/fx/razor.mjs
const ink = [
	.018,
	.046,
	.581
];
const brine = [
	2.35,
	2.66,
	3.113
];
const gold = [
	1,
	.779,
	.31
];
const positions = [
	[.382, .148],
	[.619, .246],
	[.301, .391],
	[.728, .536],
	[.356, .811]
];
function disc(fx, i, centers, splatter) {
	const { at } = fx.view, r = seed(1311 + i * 74);
	const disk = group(fx.root, "Sun disc " + (i + 1));
	disk.scale.setScalar(.917);
	const shell = revolve([
		[.001, -.064],
		[.236, -.063],
		[.629, -.034],
		[.739, -.021],
		[.751, -.012],
		[.754, 0],
		[.751, .012],
		[.739, .021],
		[.629, .034],
		[.236, .063],
		[.001, .064]
	], 112);
	shell.rotateX(Math.PI * .5);
	metal(fx, disk, shell, "dark", {
		defines: { DISC: 1 },
		wear: .238,
		hot: gold
	});
	const rim = metal(fx, disk, new T.TorusGeometry(.75, .022, 8, 112), "gold", {
		glow: 4.41,
		wear: .26,
		hot: gold
	});
	const rimglow = metal(fx, disk, new T.TorusGeometry(.728, .005, 6, 112), "gold", {
		glow: 1.061,
		wear: .3,
		hot: gold
	});
	const edge = flare(fx, gold, .69, -.34);
	const initial = at(.344, .803, .03);
	const [a, b, c, d, e] = centers;
	const path = [
		[
			[8, initial],
			[
				22,
				d,
				1.236
			],
			[
				35,
				c,
				.942
			],
			[
				44,
				b,
				.649
			],
			[
				53,
				a,
				.358
			]
		],
		[
			[11, initial],
			[
				25,
				d,
				.919
			],
			[
				37,
				c,
				.76
			],
			[
				46,
				d,
				.767
			],
			[
				51,
				e,
				.476
			],
			[
				59,
				e,
				.231
			]
		],
		[
			[14, initial],
			[
				30,
				d,
				.792
			],
			[
				41,
				c,
				.637
			],
			[
				52,
				d,
				1.212
			],
			[
				62,
				d.clone().add(V(.04, 0, .24)),
				.389
			]
		]
	][i], last = path[path.length - 1][0], launch = path[0][0];
	function pose(f) {
		const e = smooth(launch - 1, launch + 5, f);
		const side = i === 0 ? 0 : i === 1 ? -1 : 1;
		let tilt = side * .645;
		let pitch = i === 0 ? -.26 : .516;
		const start = initial.clone().add(V(side * (.563 + .141 * smooth(0, 6, f)), 0, i === 0 ? -.586 : .177));
		const p = start.clone();
		let extra = 0, heading = 0;
		for (let k = 1; k < path.length; k++) {
			const [n0, A] = path[k - 1], [n1, B, h] = path[k];
			const u = ramp(n0, n1, f);
			if (f >= n0) {
				p.copy(k === 1 ? start : A).lerp(B, u);
				extra = 4 * h * u * (1 - u);
				heading = Math.atan2(B.z - A.z, B.x - A.x);
			}
		}
		const sink = ramp(last, last + 4.779, f);
		const w = f - launch;
		tilt = lerp(tilt, .45 * Math.sin(w * .268 + i * 1.822) + .12 * Math.sin(heading), e);
		pitch = lerp(pitch, .247 * Math.cos(w * .218 + i * 4.63), e);
		const yaw = lerp(side * .441, .208 * Math.sin(f * .116) + 1.368 * Math.sin(w * .253 + i * 2.113), e);
		const rotation = new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, tilt, "ZXY"));
		const normal = V(0, 0, 1).applyQuaternion(rotation);
		if (e < 1) {
			const spread = smooth(1, launch - 2, f);
			const axis = i === 0 ? V(.19, .353, 1) : V(-side * (.791 - .41 * spread), .631 + .297 * spread, -.093).normalize();
			const init = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), axis.normalize());
			rotation.slerpQuaternions(init, rotation.clone(), e);
			normal.set(0, 0, 1).applyQuaternion(rotation);
		}
		p.y = Math.sqrt(Math.max(.003, 1 - normal.y * normal.y)) * .685 + .016 + extra - 1.796 * sink;
		return {
			p,
			rotation,
			normal
		};
	}
	fx.on((f) => {
		const { p, rotation, normal } = pose(f);
		disk.visible = f < last + 4.66;
		disk.position.copy(p);
		disk.quaternion.copy(rotation);
		disk.rotateZ(-f * .416);
		const tint = .69 + .24 * Math.sin(f * .54 + i * .23) ** 2;
		rim.u.edgeGlow.value = 7.83 * tint;
		rimglow.u.edgeGlow.value = 1.067 * tint;
		const q = V(.22, .823, 0).projectOnPlane(normal).normalize().multiplyScalar(.687).add(p);
		edge(q, disk.visible ? .524 + .957 * Math.pow(Math.max(0, Math.cos(f * .716 + i)), 6) : 0, .549);
		fx.lamp(i, p, .91, gold, disk.visible ? .46 : 0);
	});
	const goldFlash = flare(fx, gold, 1.41, .11);
	fx.on((f) => {
		goldFlash(initial, 1.51 * bell(f - launch, 1.87), 1.548);
	});
	for (let k = 1; k < path.length; k++) {
		const [n, q] = path[k];
		splatter(q, n, k === path.length - 1 ? 1.23 : .864);
		fx.hit(n, "skip", q, .73);
	}
	for (let j = 0; j < 123; j++) {
		const f = launch + r() * (last - launch);
		const { p, rotation } = pose(f);
		const ray = V(Math.cos(j), Math.sin(j), 0).applyQuaternion(rotation).multiplyScalar(.742);
		splatter.gold(p.add(ray), f);
	}
	return pose;
}
function shard(fx, p, q, f, h, r, reverse) {
	const root = group(fx.root, "Cobalt tooth");
	const along = q.clone().sub(p).normalize();
	const across = V(-along.z, 0, along.x);
	const base = .337 + .083 * r();
	const lean = h * (.447 + r() * .207);
	const shift = .061 * (r() - .5);
	const tip = V(reverse * lean, h, .091 * (r() - .5)).addScaledVector(along, .148 * h);
	const foot = [
		[-1, .064],
		[-.677, -.71],
		[-.074, -.947],
		[.829, -.62],
		[1.11, .146],
		[.379, .94],
		[-.591, .724]
	].map(([x, y]) => along.clone().multiplyScalar(x * base).addScaledVector(across, y * base * .673).setY(-.087));
	const mid = foot.map((v) => v.clone().lerp(tip, r() * .17 + .194).addScaledVector(across, shift).addScaledVector(along, .041));
	const bands = [];
	for (let j = 0; j < foot.length; j++) {
		const k = (j + 1) % foot.length;
		const g = grid(1, 2, (u, v, x, y) => {
			const a = x ? k : j;
			return y === 2 ? tip : y === 1 ? mid[a] : foot[a];
		}).toNonIndexed();
		g.computeVertexNormals();
		bands.push(g);
	}
	root.position.copy(p);
	const body = fx.draw(batch(bands), "mesh.vert", "fin.frag", {}, "solid", { parent: root });
	fx.on((n) => {
		const x = n - f;
		root.visible = x > -.268;
		if (!root.visible) return;
		const u = 1 - (1 - ramp(-.268, 4.63, x)) ** 2;
		const s = Math.max(.001, u + .066 * kick(x - 3.24, 3.8) * Math.sin((x - 3.24) * .951));
		root.scale.set(.6 + .4 * s, s, .63 + .37 * s);
		root.position.copy(p).addScaledVector(tip, -.14 * (1 - u));
	});
	return body;
}
function razor(fx) {
	const { at } = fx.view, p = spray(fx, 345), r = seed(7272);
	const centers = positions.map(([x, y]) => at(x, y, .018));
	const water = surge(fx, 234);
	function splash(a, n, k = 1) {
		for (let j = 0; j < Math.round(12 * k); j++) {
			const v = polar(.492 + r() * 2.74, r() * tau);
			const h = .062 + (j % 3 === 0 ? .826 : .466) * r() ** 1.42;
			water.arc(a, n - 1.26 + r() * 2, v, h, .087 + .263 * r(), j % 3 === 0 ? ink : brine, .98, j % 3 === 0 ? .21 : 1);
		}
		p.burst(a, n - .492, Math.round(k * 184), {
			mode: 2,
			tint: brine,
			power: .831,
			size: .024,
			spread: .193,
			speed: 3.02,
			rise: 5.6,
			life: .668,
			delay: 1.69,
			g: 19.14,
			stretch: .0062
		});
		p.burst(a, n - .2, Math.round(k * 59), {
			mode: 2,
			tint: ink,
			power: 1,
			size: .023,
			spread: .132,
			speed: 2.536,
			rise: 4.73,
			life: .714,
			delay: 1.61,
			g: 14.57,
			stretch: .0041
		});
		p.haze(a, n, 7, {
			power: .527,
			size: .691,
			tint: [
				1.58,
				1.46,
				1.35
			],
			speed: 1.371,
			rise: 1.028,
			life: .596,
			g: 1.83,
			delay: 2.36
		});
		p.chips(a, n, Math.round(k * 22), {
			size: .065,
			spread: .158,
			rise: 3.727,
			speed: 2.2,
			life: 1.58
		});
	}
	splash.gold = (a, n) => p.burst(a, n, 1, {
		power: 2.66,
		tint: gold,
		size: .014,
		speed: .358,
		rise: .67,
		g: 3.11,
		life: .21,
		delay: .1
	});
	for (let j = 0; j < 3; j++) disc(fx, j, centers, splash);
	const starts = [
		53,
		44,
		35,
		22,
		51
	], erect = [
		77,
		86,
		93.5,
		103,
		112
	];
	const strips = [];
	const launch = at(.344, .803, .023);
	for (let i = 0; i < 14; i++) {
		const a = polar(r() * .741, r() * tau).add(launch);
		p.burst(a, -.91, 8, {
			mode: 2,
			tint: ink,
			power: .93,
			size: .036,
			spread: .137,
			speed: .691,
			rise: 1.242,
			delay: 8.44,
			life: .427,
			g: 7.648
		});
	}
	p.chips(launch, 7, 28, {
		speed: 2.61,
		rise: 2.13,
		size: .084,
		spread: .663
	});
	splash(centers[4], 63, .904);
	for (let i = 0; i < 4; i++) {
		const a = centers[i], b = centers[i + 1];
		const across = V(a.z - b.z, 0, b.x - a.x).normalize();
		const count = Math.round(a.distanceTo(b) / .657);
		strips.push(grid(1, 56, (u, v, x, y, attr) => {
			attr.push(i === 3 ? 46 : starts[i], starts[i + 1], erect[i], erect[i + 1]);
			return mix(a, b, v).addScaledVector(across, (u - .5) * 1.416).setY(.0065);
		}));
		for (let j = 0; j < count; j++) {
			const u = (j + .023 * r()) / count;
			const q = mix(a, b, u), start = lerp(erect[i], erect[i + 1], u);
			shard(fx, q, b, start, .513 + r() * .557 + (j % 4 === 0 ? .487 : 0) + (j === 0 ? .347 : 0), r, i % 2 ? 1 : -1);
			splash(q, start, .619);
			if (j % 3 === 0) fx.hit(start, "tooth", q, 1.17);
			const s = i === 3 ? lerp(46, 51, u) : lerp(starts[i], starts[i + 1], u);
			p.burst(q, s, 33, {
				mode: 2,
				tint: ink,
				power: .97,
				size: .02,
				spread: .209,
				speed: 2.128,
				rise: 3.329,
				delay: 1.45,
				life: .42,
				g: 13.88
			});
			p.burst(q, s, 24, {
				mode: 2,
				tint: brine,
				power: .94,
				size: .022,
				spread: .156,
				speed: 1.667,
				rise: 2.983,
				delay: 1.33,
				life: .391,
				g: 14.8
			});
		}
	}
	fx.draw(batch(strips), "mesh.vert", "brine.frag", {}, "blend", {
		order: 4,
		reflect: false,
		defines: { USE_ATTR: 1 }
	});
	const last = centers[4];
	shard(fx, last, centers[3], 112, 2.16, r, 1);
	splash(last, 112, 1.96);
	p.chips(last, 112, 64, {
		size: .109,
		rise: 4.31,
		speed: 2.66
	});
	fx.hit(112, "break", last, 1.34);
	water.build();
	p.build([
		.694,
		.657,
		.568
	], .08);
}

// source/iii/fx/seam.mjs
const vaultAngle = -.769;
const vaultCenter = V(.183, 0, .113);
const bridgeAngle = -.502;
function toWorld(x, y, z, angle = vaultAngle, center = vaultCenter) {
	const c = Math.cos(angle), s = Math.sin(angle);
	return V(x * c + z * s, y, -x * s + z * c).add(center);
}
function seam(fx, count = 168) {
	const g = grid(6, count, () => V(), true);
	const m = fx.draw(g, "mesh.vert", "seam.frag", { power: 1 }, "solid", {
		cast: false,
		reflect: false,
		order: 1
	});
	const p = g.getAttribute("position");
	const u = [
		-1.41,
		-1,
		-.986,
		0,
		.986,
		1,
		1.41
	], h = [
		-.83,
		.015,
		-.116,
		-.297,
		-.116,
		.015,
		-.83
	];
	function move(fn) {
		for (let j = 0; j <= count; j++) {
			const { center, normal, width, y = 0, depth = 1 } = fn(j / count, j);
			for (let i = 0; i <= 6; i++) {
				const x = width * u[i];
				const solid = fx.u.uIntegrated.value > .5;
				const channel = center.y + h[i] * depth + y;
				const surface = .008 + Math.min(.091, Math.max(0, center.y + y)) * (1 + h[i]);
				const height = solid || width < .001 ? channel : surface;
				p.setXYZ(j * 7 + i, center.x + normal.x * x, height, center.z + normal.z * x);
			}
		}
		p.needsUpdate = true;
	}
	return {
		m,
		move
	};
}

// source/iii/fx/scars.mjs
function cuts(fx, tint, n = 100) {
	const pieces = [], r = seed(n);
	function cut(a, b, start, duration, width, jag = .15, weight = 1, detail = 1) {
		const len = b.distanceTo(a);
		const steps = Math.max(4, Math.floor(len / .087 * detail));
		const across = V(a.z - b.z, 0, b.x - a.x).normalize();
		const nodes = [a.clone()];
		const phase = r() * 23.41;
		for (let i = 1; i < steps; i++) {
			const u = i / steps;
			const d = .42 * Math.sin(u * 17 + phase) + .2 * Math.cos(42 * u + phase) + .206 * Math.sin(29 * u) + .454 * (r() - .5);
			const p = mix(a, b, u).addScaledVector(across, d * jag * Math.min(1, Math.sin(Math.PI * u) * 3));
			nodes.push(p);
		}
		nodes.push(b.clone());
		pieces.push(grid(1, steps, (u, v, x, y, attr) => {
			attr.push(start, duration, weight, phase);
			return nodes[y].clone().addScaledVector(across, (2 * u - 1) * width);
		}));
	}
	function create() {
		return fx.draw(batch(pieces), "mesh.vert", "scar.frag", {
			tint: V(...tint),
			intensity: 1
		}, "blend", {
			order: 3,
			reflect: false,
			defines: { USE_ATTR: 1 }
		});
	}
	return {
		cut,
		create
	};
}

// source/iii/fx/needle.mjs
function needle(fx) {
	const root = group(fx.root, "Silver needle");
	const shaft = revolve([
		[.001, 0],
		[.026, .468],
		[.041, 1.128],
		[.049, 1.967],
		[.057, 2.41],
		[.048, 2.57],
		[.013, 2.611]
	], 20);
	const eye = wire([
		V(0, 2.551),
		V(-.063, 2.633),
		V(-.106, 2.843),
		V(-.092, 3.03),
		V(0, 3.094),
		V(.092, 3.03),
		V(.106, 2.843),
		V(.063, 2.633)
	], .027, 64, 9, true);
	metal(fx, root, batch([shaft, eye]), "silver", {
		defines: { NEEDLE: 1 },
		wear: .162
	});
	const collar = revolve([
		[.056, 2.427],
		[.069, 2.443],
		[.069, 2.472],
		[.056, 2.488],
		[.072, 2.521],
		[.069, 2.529]
	], 20);
	metal(fx, root, collar, "gold", { wear: .32 });
	const star = flare(fx, [
		.862,
		.94,
		1
	], 1.7, -.586);
	function pose(p, axis, f, visible) {
		root.visible = visible;
		root.position.copy(p);
		const dir = axis.clone().normalize();
		const x = V().crossVectors(dir, V(.13, .393, 1)).normalize();
		if (x.lengthSq() < .5) x.set(1, 0, 0);
		const z = V().crossVectors(x, dir).normalize();
		root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, dir, z));
		root.rotateY(.373 * Math.sin(f * .39));
		const top = p.clone().addScaledVector(dir, 2.847);
		const scatter = .182 + 1.49 * (bell(f - 23, 1.2) + bell(f - 32, 1.4) + bell(f - 56, 1.4) + bell(f - 73, 1.66));
		star(p.clone().addScaledVector(dir, 2.474), visible ? scatter : 0, .757);
		return top;
	}
	return pose;
}
function yarn(fx, count, width, twist = 69, whisker = 0) {
	const tube = strand(fx, count, whisker ? 4 : 8);
	const m = fx.draw(tube.g, "mesh.vert", "thread.frag", {
		twist,
		fade: 1,
		whisker
	}, "glass", {
		cast: !whisker,
		order: whisker ? 14 : 12
	});
	return function(path, visible = 1, mod = () => 1) {
		m.visible = visible > .003;
		if (!m.visible) return;
		m.u.fade.value = visible;
		tube.bend(path, (t, i) => Math.max(12e-5, width * mod(t, i)));
	};
}
function needlePath(fx, holes, times) {
	const { at } = fx.view;
	const open = at(.393, .514, .018), first = holes[0];
	const decoy = at(.684, .733, .012);
	const set = needle(fx);
	const tie = V(.409, .891, -.241);
	function flight(f) {
		let dir = V(-.69, .727, -.041);
		let n = 0, tip = open.clone();
		let span = 0;
		for (let j = 1; j < times.length; j++) if (f >= times[j]) n = j;
		if (f < 28) {
			span = smooth(18.46, 27.95, f);
			tip.lerp(first, span);
			tip.y += 3.64 * span * (1 - span);
			dir.x = -.612 + .206 * Math.sin(f * .242);
			dir.y = .763;
		} else if (f < 42) {
			if (f < 33) {
				span = ramp(28, 33, f);
				tip.copy(mix(first, decoy, span));
				tip.y += 5.384 * span * (1 - span);
				dir.copy(V(-.621, .72, .176)).lerp(V(.354, .918, .133), smooth(28, 32.87, f));
			} else {
				span = ramp(33, 42, f);
				tip.copy(mix(decoy, holes[1], smooth(33, 42, f)));
				tip.y += 5.708 * span * (1 - span);
				dir.copy(V(.354, .918, .133)).lerp(V(-.34, .947, -.01), smooth(33, 42, f));
			}
		} else if (n < holes.length - 1) {
			span = ramp(times[n], times[n + 1], f);
			tip.copy(mix(holes[n], holes[n + 1], smooth(0, 1, span)));
			tip.y += 4 * span * (1 - span) * (.652 + .13 * Math.sin(n));
			dir.copy(V(.493 + .212 * Math.cos(f * .672), .843, -.256 + .348 * Math.sin(f * .57)));
			dir.lerp(tie, smooth(54, 61, f));
		} else {
			const t = ramp(76, 86.7, f);
			tip.copy(holes[n]);
			dir.copy(tie);
			dir.x += .059 * Math.sin(f * .478) * windowed(58, 62, 74, 78, f);
			tip.addScaledVector(dir, Math.pow(t, 1.86) * 8.54);
			tip.y += .61 * bell(f - 80.7, 1.74);
		}
		return {
			tip,
			n,
			span,
			eye: set(tip, dir, f, f < 87)
		};
	}
	return {
		flight,
		decoy
	};
}

// source/iii/fx/slip.mjs
const punches = [
	[.24, .712],
	[.404, .753],
	[.343, .643],
	[.511, .684],
	[.445, .572],
	[.589, .601],
	[.522, .499],
	[.662, .528],
	[.592, .438],
	[.714, .476],
	[.666, .386],
	[.747, .44]
];
const times = [
	28,
	42,
	44,
	45.3,
	47.4,
	48.8,
	51.3,
	53.8,
	55.8,
	57.7,
	59.2,
	61
];
function rip(t) {
	return 94.63 - 12.74 * t;
}
function gash(fx, p) {
	const r = seed(862), breaks = cuts(fx, mint, 628);
	const { m, move } = seam(fx);
	const across = toWorld(1, 0, 0).sub(toWorld(0, 0, 0));
	const line = (t) => toWorld(0, .017, 5.98 - t * 13.76);
	const shake = Array.from({ length: 169 }, () => r() - .5);
	for (let j = 0; j < 38; j++) {
		const u = (j + .45) / 38;
		const a = line(u).setY(.074), f = rip(u);
		const q = a.clone().addScaledVector(across, (r() - .5) * 1.97);
		if (j % 2 === 1) breaks.cut(a, q, f, 2.13, .156 + r() * .123, .113);
		p.chips(a, f, 8, {
			speed: 1.548,
			rise: 3.38 + r() * 3.61,
			size: .129,
			life: 1.742
		});
		p.burst(a, f, 19, {
			speed: 1.533,
			rise: 4.696,
			size: .011,
			life: .851,
			tint: mint,
			power: 1.38
		});
		if (j % 4 === 0) p.haze(a, f, 9, {
			tint: [
				.249,
				.483,
				.396
			],
			size: .758,
			power: .316,
			delay: 2.14,
			speed: .76,
			rise: 1.19
		});
	}
	const scars = breaks.create();
	fx.on((f) => {
		m.visible = f > 28;
		m.u.power.value = .039 + 1.391 * smooth(81, 89, f) - .419 * smooth(97, 120, f);
		scars.u.intensity.value = .841 + 1.21 * bell(f - 94, 8.366);
		move((u, j) => {
			const born = 61 - 33 * (1 - u), pre = smooth(born - 5, born + 2, f);
			const through = smooth(rip(u) - .42, rip(u) + 2.83, f);
			const progress = (.043 * pre + .154 * through) * windowed(.012, .19, .88, 1, u);
			const q = line(u).addScaledVector(across, (shake[j] + .33 * Math.sin(u * 72)) * (.014 + through * .061));
			const width = Math.max(5e-4, progress * (.982 + .49 * shake[j]));
			return {
				center: q,
				normal: across,
				width,
				y: progress < .001 ? -.19 : -.011 + through * .094,
				depth: .23 + .57 * through
			};
		});
		if (f > 80) for (let i = 0; i < 9; i++) {
			const t = (i + .46) / 9;
			const v = smooth(rip(t) - 1, rip(t) + 3, f);
			fx.lamp(i, line(t).add(V(0, .169, 0)), 1.91, mint, v * (.691 + .814 * kick(f - rip(t), 6.9) - .29 * smooth(95, 120, f)));
		}
	});
}
function slip(fx) {
	const { at } = fx.view, p = spray(fx, 531), r = seed(887);
	const holes = punches.map(([x, y]) => at(x, y, .052));
	const { flight, decoy } = needlePath(fx, holes, times);
	const start = at(.394, .516, .034);
	const thread = yarn(fx, 396, .032, 136), stray = yarn(fx, 286, .0069, 102, 1);
	const tail = yarn(fx, 106, .03, 44);
	const free = Array.from({ length: 5 }, (_, i) => yarn(fx, 224, i === 0 ? .053 : .0104, 96 + i * 17, i === 0 ? 0 : 1));
	const flare0 = flare(fx, mint, .748, 0, false);
	const holeGlow = holes.map((a, j) => {
		const f = times[j];
		fx.hit(f, "stitch", a, .364);
		p.burst(a, f - .241, 65, {
			speed: 1.74,
			rise: 2.198,
			power: 1.96,
			life: .649,
			size: .014,
			tint: cream,
			delay: 1.33
		});
		p.burst(a, f, 31, {
			speed: .85,
			rise: 2.24,
			power: 1.27,
			life: .49,
			size: .013,
			tint: magenta,
			delay: 1.44
		});
		p.chips(a, f, 9, {
			size: .062,
			speed: 1.264,
			life: 1.761,
			rise: 2.97
		});
		p.burst(a, rip(j / 11), 41, {
			speed: 1.047,
			rise: 3.694,
			power: 1.453,
			life: .671,
			size: .013,
			tint: magenta
		});
		return flare(fx, [
			1,
			.21,
			.076
		], .815, -.311, false);
	});
	for (const [a, n] of [[start, 18.2], [decoy, 33]]) {
		p.burst(a, n - .33, 109, {
			speed: .851,
			rise: 2.607,
			power: 2.6,
			tint: mint,
			size: .016,
			life: .66
		});
		p.chips(a, n, 12, {
			size: .083,
			rise: 4.49,
			speed: 1.26,
			life: 1.31
		});
	}
	fx.hit(33, "feint", decoy, .619);
	for (let i = 0; i < 6; i++) fx.hit(83.23 + i * 2.13, "split", toWorld(0, 0, -5 + i * 1.933), 1.14);
	const final = [
		[
			.183,
			.47,
			2.1
		],
		[
			.237,
			.369,
			2.31
		],
		[
			.389,
			.293,
			2.47
		],
		[
			.494,
			.314,
			2.38
		],
		[
			.59,
			.401,
			1.978
		],
		[
			.644,
			.363,
			2.03
		],
		[
			.597,
			.244,
			2.39
		],
		[
			.63,
			.169,
			2.276
		],
		[
			.719,
			.173,
			1.98
		],
		[
			.813,
			.211,
			1.672
		],
		[
			.887,
			.162,
			1.576
		]
	].map((q) => at(...q));
	const opening = [
		at(.075, .817, .064),
		at(.12, .742, .287),
		at(.203, .692, .39),
		at(.157, .558, .776),
		at(.164, .467, 1.411)
	];
	function escape(t, f) {
		const q = spline(final, t);
		const time = (f - 95) / 24;
		q.y += .116 * Math.sin(13.46 * t - f * .223) + time * .46;
		q.x += .19 * Math.sin(f * .187 + 17.24 * t) + time * .17;
		q.z += .336 * Math.sin(f * .193 + 11.24 * t);
		return q;
	}
	for (let i = 0; i < 506; i++) {
		const t = r(), f = rip(t) + 1.86 + r() * 8.23;
		const pos = escape(t, f);
		p.burst(pos, f, 1, {
			tint: magenta,
			power: 2.031,
			size: .012,
			speed: .843,
			rise: .716,
			life: .601,
			g: 3.44,
			delay: .72,
			spread: .149,
			stretch: .017
		});
	}
	fx.on((f) => {
		const { n, eye } = flight(f);
		flare0(f < 30 ? start : decoy, 2.73 * (kick(f - 18, 5.36) + kick(f - 33, 4.27)), 1.328);
		const taken = Math.min(10, n);
		const active = windowed(26.94, 28.45, 93, 96, f);
		const tension = smooth(60, 69, f);
		function segment(j, t, out = V()) {
			const a = holes[j], b = holes[j + 1];
			const u = 4 * t * (1 - t);
			const next = times[j + 1];
			const amp = .217 + .051 * Math.sin(j * 14.9) + .087 * kick(f - next, 6.01) * Math.sin((f - next) * 1.339);
			const q = out.copy(a).lerp(b, t);
			q.y += amp * u * (1 - .286 * tension);
			q.x += .094 * Math.sin(5 * t + j) * u * (1 - tension);
			q.z += .076 * Math.sin(4 * t + j) * u;
			return q;
		}
		function rope(t, out) {
			const k = t * 11, j = Math.min(10, Math.floor(k)), u = k - j;
			const q = segment(j, u, out);
			if (j >= n && n < 11) {
				const s = n === 0 ? smooth(35, 42, f) : smooth(times[j], times[j + 1], f);
				if (j === n) {
					const pin = holes[n].clone().lerp(eye, u);
					pin.y += u * (1 - u) * .34;
					q.lerp(pin, 1 - s);
				} else {
					const s0 = n === 0 ? smooth(35, 42, f) : smooth(times[n], times[n + 1], f);
					q.copy(eye).lerp(holes[n + 1], s0);
				}
			}
			const up = smooth(rip(t) - .49, rip(t) + 3.79, f);
			if (up > 0) {
				q.lerp(escape(t, f), up);
				q.y += .42 * Math.sin(Math.PI * up);
			}
			return q;
		}
		const radius = (t) => smooth(0, .012, t) * smooth(1, .991, t) * smooth(0, .025, taken + 1 - t * 11) * mixRadius(t);
		function mixRadius(t) {
			return f > 81 ? 1 : smooth(10.05, 9.997, t * 11);
		}
		thread(rope, active, radius);
		stray((t, out) => {
			rope(t, out);
			out.x += .018 * Math.sin(t * 143 + f * .147);
			out.y += .022 * Math.cos(t * 92 - f * .308);
			out.z += .028 * Math.sin(t * 135);
			return out;
		}, active * .768, radius);
		const end = eye.clone().add(V(.893, .204, -.228));
		const initial = [...opening, eye];
		const extra = [
			eye,
			eye.clone().add(V(.446, .177, .093)),
			end,
			end.clone().add(V(.443, -.315, .301))
		];
		const guide = n >= 10 ? holes[10] : n === 0 ? mix(eye, holes[1], smooth(35, 42, f)) : mix(eye, holes[n + 1], smooth(times[n], times[n + 1], f));
		const loose = windowed(18, 18.01, 80, 83, f);
		tail((t, out) => {
			const u = smooth(25.75, 29.29, f);
			const q = spline(initial, t, out);
			const lead = spline(extra, 1 - t);
			q.lerp(lead, u);
			if (f > 27.61) {
				const s = f < 61 ? .779 : .751;
				const v = ramp(0, s, t);
				const front = guide.clone().lerp(eye, v);
				front.y += 4 * v * (1 - v) * (.267 + .105 * Math.cos(f * .69));
				if (t >= s) {
					const h = ramp(s, 1, t);
					front.copy(spline(extra, h));
					front.y -= h * (1.073 + .252 * Math.sin(f * .551));
					front.x -= h * (1.164 + .268 * Math.sin(f * .31));
				}
				q.lerp(front, smooth(27.62, 28.82, f));
			}
			if (f < 28) q.x += .38 * Math.sin(12.41 * t + f * .461) * Math.sin(t * Math.PI);
			return q;
		}, f < 18.1 ? 1 : loose, (t) => smooth(f < 28 ? 0 : 1, f < 28 ? .16 : .886, t));
		for (let k = 0; k < free.length; k++) {
			const show = windowed(80.5, 84, 104 - k * .521, 117 - k * .423, f) * (k === 0 ? 1 : .773);
			free[k]((t, out) => {
				const q = escape(t, f);
				const s = smooth(rip(t) - 1.32, rip(t) + 4.32, f);
				const anchor = segment(Math.min(10, Math.floor(t * 11)), t === 1 ? 1 : t * 11 % 1, out);
				if (s < 1) {
					q.lerp(anchor, 1 - s);
					q.y += .32 * Math.sin(Math.PI * s);
				}
				if (k) {
					const z = .045 + .177 * (.5 + .5 * Math.sin(t * 12.24 + k * 33.62 + f * .146)) ** 2;
					q.x += z * Math.cos(t * 19.153 + k * 23.12 + f * .241);
					q.y += z * Math.sin(t * 35.72 + k * 39.14 + f * .19);
					q.z += z * Math.sin(t * 41.731 + k * 18.29);
				}
				return q;
			}, show, (t) => windowed(0, .08, .82, 1, t) * smooth(rip(t) - 1.44, rip(t) + 2.36, f) * smooth(118 - 18 * (1 - t), 101 - 17 * (1 - t), f));
		}
		holes.forEach((a, j) => {
			const q = windowed(times[j] - .36, times[j] + .19, rip(j / 11), rip(j / 11) + 1.74, f) * (.591 + kick(f - times[j], 3.41) * 1.757 + .133 * bell(f - rip(j / 11), 1.831));
			holeGlow[j](a, q, .781);
			fx.lamp(j, a.clone().add(V(0, .151, 0)), 1.291, [
				1,
				.062,
				.073
			], q * .63);
		});
		if (f < 40) fx.lamp(11, f < 30 ? start : decoy, 1.36, mint, 1.9 * (kick(f - 18, 5.36) + kick(f - 33, 4.27)));
	});
	gash(fx, p);
	p.build([
		.221,
		.557,
		.426
	], .241);
}

// source/iii/fx/sickle.mjs
const paths = [
	[
		[0, [
			[
				.154,
				.797,
				.181
			],
			[
				.287,
				.771,
				.327
			],
			[
				.431,
				.673,
				.582
			],
			[
				.526,
				.542,
				.763
			],
			[
				.558,
				.443,
				.964
			]
		]],
		[13, [
			[
				.146,
				.816,
				.116
			],
			[
				.298,
				.788,
				.341
			],
			[
				.43,
				.659,
				.463
			],
			[
				.54,
				.473,
				.837
			],
			[
				.582,
				.357,
				1.13
			]
		]],
		[25, [
			[
				.24,
				.738,
				.354
			],
			[
				.34,
				.678,
				.439
			],
			[
				.471,
				.562,
				.593
			],
			[
				.533,
				.469,
				.927
			],
			[
				.591,
				.393,
				1.464
			]
		]],
		[36, [
			[
				.294,
				.611,
				.418
			],
			[
				.447,
				.512,
				.749
			],
			[
				.559,
				.401,
				1.254
			],
			[
				.581,
				.339,
				1.664
			],
			[
				.617,
				.313,
				1.832
			]
		]]
	],
	[
		[16, [
			[
				.65,
				.417,
				.61
			],
			[
				.718,
				.352,
				1.17
			],
			[
				.774,
				.272,
				1.77
			],
			[
				.786,
				.205,
				2.274
			],
			[
				.77,
				.181,
				2.421
			]
		]],
		[23, [
			[
				.648,
				.418,
				.964
			],
			[
				.764,
				.283,
				1.677
			],
			[
				.776,
				.189,
				2.14
			],
			[
				.713,
				.164,
				2.583
			],
			[
				.58,
				.257,
				2.532
			]
		]],
		[29, [
			[
				.781,
				.244,
				1.85
			],
			[
				.713,
				.177,
				2.331
			],
			[
				.526,
				.286,
				2.252
			],
			[
				.369,
				.454,
				1.65
			],
			[
				.285,
				.618,
				1.148
			]
		]],
		[36, [
			[
				.656,
				.231,
				2.132
			],
			[
				.43,
				.332,
				1.96
			],
			[
				.289,
				.586,
				1.345
			],
			[
				.391,
				.616,
				1.183
			],
			[
				.615,
				.401,
				1.717
			]
		]],
		[43, [
			[
				.241,
				.527,
				1.758
			],
			[
				.355,
				.356,
				2.107
			],
			[
				.504,
				.267,
				2.17
			],
			[
				.65,
				.245,
				2.442
			],
			[
				.667,
				.329,
				2.425
			]
		]],
		[49, [
			[
				.216,
				.617,
				1.441
			],
			[
				.373,
				.589,
				1.973
			],
			[
				.562,
				.442,
				2.464
			],
			[
				.678,
				.238,
				2.871
			],
			[
				.461,
				.272,
				2.65
			]
		]],
		[57, [
			[
				.158,
				.591,
				1.484
			],
			[
				.277,
				.626,
				1.596
			],
			[
				.496,
				.473,
				2.188
			],
			[
				.663,
				.285,
				2.494
			],
			[
				.567,
				.169,
				2.638
			]
		]]
	],
	[
		[33, [
			[
				.58,
				.252,
				2.634
			],
			[
				.632,
				.273,
				2.431
			],
			[
				.699,
				.371,
				2.18
			],
			[
				.724,
				.466,
				1.873
			],
			[
				.718,
				.49,
				1.661
			]
		]],
		[39, [
			[
				.716,
				.521,
				1.163
			],
			[
				.647,
				.388,
				1.594
			],
			[
				.494,
				.276,
				2.04
			],
			[
				.352,
				.239,
				2.46
			],
			[
				.286,
				.273,
				2.611
			]
		]],
		[46, [
			[
				.663,
				.598,
				1.228
			],
			[
				.536,
				.522,
				1.549
			],
			[
				.364,
				.403,
				1.89
			],
			[
				.28,
				.236,
				2.31
			],
			[
				.429,
				.22,
				2.281
			]
		]],
		[53, [
			[
				.704,
				.618,
				.974
			],
			[
				.527,
				.535,
				1.215
			],
			[
				.376,
				.403,
				1.66
			],
			[
				.285,
				.258,
				2.11
			],
			[
				.331,
				.199,
				2.383
			]
		]],
		[58, [
			[
				.764,
				.553,
				1.043
			],
			[
				.537,
				.534,
				1.26
			],
			[
				.367,
				.422,
				1.719
			],
			[
				.29,
				.32,
				2.132
			],
			[
				.263,
				.236,
				2.6
			]
		]]
	],
	[
		[35, [
			[
				.791,
				1.21,
				.819
			],
			[
				.774,
				1.09,
				1.023
			],
			[
				.771,
				1.02,
				1.242
			],
			[
				.77,
				.985,
				1.462
			],
			[
				.761,
				.914,
				1.671
			]
		]],
		[39, [
			[
				.804,
				1.15,
				.987
			],
			[
				.783,
				.944,
				1.198
			],
			[
				.727,
				.677,
				1.766
			],
			[
				.654,
				.511,
				2.203
			],
			[
				.575,
				.398,
				2.753
			]
		]],
		[43, [
			[
				.529,
				.697,
				1.132
			],
			[
				.672,
				.568,
				1.478
			],
			[
				.767,
				.431,
				1.861
			],
			[
				.813,
				.327,
				2.221
			],
			[
				.839,
				.218,
				2.53
			]
		]],
		[49, [
			[
				.293,
				.725,
				1.392
			],
			[
				.416,
				.725,
				1.45
			],
			[
				.633,
				.547,
				1.884
			],
			[
				.759,
				.319,
				2.793
			],
			[
				.751,
				.196,
				3.017
			]
		]],
		[57, [
			[
				.276,
				.669,
				1.597
			],
			[
				.388,
				.694,
				1.81
			],
			[
				.562,
				.537,
				2.138
			],
			[
				.746,
				.311,
				2.706
			],
			[
				.72,
				.144,
				3.111
			]
		]]
	]
];
const impactFrames = [
	68,
	72,
	76,
	80
];
const green = [
	.669,
	1,
	.228
];
const lilac = [
	.611,
	.289,
	1
];
function sickle(fx, i, target, p) {
	const keys = paths[i].map(([f, list]) => [f, list.map((q) => fx.view.at(...q))]);
	const { g, set } = ribbon(fx, 136, 16);
	const blade = fx.draw(g, "mesh.vert", "blade.frag", {
		phase: i * .991,
		ignite: 0,
		alpha: 1
	}, "solid");
	const core = flare(fx, green, .777, .693, false), shine = flare(fx, i % 2 === 0 ? lilac : green, .281, -.431, false);
	const birth = keys[0][0], drop = impactFrames[i], sign = i < 2 ? -1 : 1;
	const tangent = V(), normal = V(), binormal = V(), a = V(), b = V(), eye = V(.014, .382, .925).normalize();
	function arc(f) {
		let first = keys[0], next = first;
		for (const entry of keys) {
			next = entry;
			if (entry[0] >= f) break;
			first = entry;
		}
		const t = first === next ? 0 : smooth(first[0], next[0], f);
		return first[1].map((p, j) => p.clone().lerp(next[1][j], t));
	}
	for (let j = 0; j < 121; j++) {
		const r = fx.rng;
		const f = lerp(birth, i === 0 ? 32 : 56, r());
		const q = spline(arc(f), r());
		p.burst(q, f, 1, {
			spread: .19,
			delay: 0,
			power: 1.613,
			size: .018,
			life: .541,
			rise: .713,
			speed: 1.163,
			g: 3.66,
			tint: j % 3 ? green : lilac,
			stretch: .011
		});
		if (j % 4 === 0) p.chips(q, f, 1, {
			size: .097,
			speed: 1.613,
			rise: 1.603,
			life: 1.059,
			gravity: 5.241
		});
	}
	fx.on((f) => {
		const open = i === 0 ? smooth(38, 27, f) : smooth(birth, birth + 3.3, f) * smooth(61, 57, f);
		const descend = windowed(58.5, 62.6, drop + 2, drop + 8, f);
		const alpha = Math.max(open, descend);
		blade.visible = alpha > .016;
		if (!blade.visible) {
			core(target, 0, 0);
			shine(target, 0, 0);
			return;
		}
		const points = arc(f);
		const k = ramp(60, drop, f);
		const contact = kick(f - drop, 4.66);
		const up = 2.974 * (1 - k * k);
		const out = ramp(drop, drop + 7.3, f);
		const rise = smooth(57, 61, f);
		const bend = sign * (i > 1 ? 1.47 : .514);
		const cut = [
			V(0, -.17, 0),
			V(bend * .334, .89, .048),
			V(bend * .67, 1.9, -.214),
			V(bend, 2.874, -.33),
			V(bend * 1.14, 3.222, -.232)
		];
		for (let j = 0; j < 5; j++) {
			const end = cut[j];
			end.multiplyScalar(.307 + .693 * k);
			end.x += sign * .755 * (1 - k);
			end.y += up * (.864 + .062 * i) - out * out * 3.8;
			end.z -= 1.73 * (1 - k);
			end.add(target);
			points[j].lerp(end, rise);
		}
		const bright = [
			10,
			24,
			37,
			42
		][i];
		const width = [
			.275,
			.379,
			.282,
			.401
		][i] * (1 + .262 * smooth(58, 63, f));
		const head = bell(f - bright, 5.53) + bell(f - 47, 3.211) * .26;
		const twist = lerp(.349, .761, bell(f - 40, 5.47));
		blade.u.ignite.value = .426 * head + .861 * contact;
		set((t, u, q, j, l) => {
			if (!l) {
				const z = spline(points, t - .001, a);
				const y = spline(points, t + .001, b);
				tangent.subVectors(y, z).normalize();
				normal.crossVectors(tangent, eye).normalize();
				normal.applyAxisAngle(tangent, .168 + .433 * Math.sin(i + 4.627 * t + f * .101) * twist);
				binormal.crossVectors(tangent, normal).normalize();
				spline(points, t, a);
			}
			const w = width * alpha * Math.pow(Math.max(1e-6, Math.sin(Math.PI * t)), .693) * (.93 + .13 * Math.sin(t * 7.991 + i));
			const thickness = (.071 * Math.sin(u * Math.PI) + .046 * Math.sin(u * 2.27 * Math.PI)) * (.5 + .5 * Math.cos(.35 + 3 * t));
			return q.copy(a).addScaledVector(normal, w * (u - .5)).addScaledVector(binormal, thickness * w);
		});
		g.computeVertexNormals();
		core(points[4], (head * 2.46 + .511 * open) * smooth(51, 46, f), .987);
		shine(points[0], descend * .526 + head * .276, 1.061);
	});
}

// source/iii/fx/split.mjs
const zero = V();
const point = (x, z, y = .011) => toWorld(x, y, z, bridgeAngle, zero);
const stops = [
	[-1, 2.43],
	[-1, -.33],
	[1, 2.72],
	[1, .469]
];
function split(fx) {
	const p = spray(fx, 419), r = seed(317);
	for (let i = 0; i < 4; i++) {
		const [x, z] = stops[i], q = point(x, z), hit = impactFrames[i];
		const hue = i % 3 === 0 ? lilac : green;
		const spot = flare(fx, hue, 1.16, .268, false);
		sickle(fx, i, q, p);
		fx.hit(hit, "sever", q, 1.123);
		p.burst(q, hit - .43, 118, {
			tint: hue,
			speed: 2.839,
			rise: 4.617,
			power: 3.321,
			life: .641,
			size: .017,
			stretch: .015
		});
		p.burst(q, hit, 91, {
			tint: [
				1,
				.981,
				1
			],
			speed: 4.791,
			rise: 7.136,
			power: 2.941,
			life: .34,
			size: .014,
			stretch: .013
		});
		p.haze(q, hit, 11, {
			tint: hue,
			speed: 1.314,
			life: .693,
			rise: .773,
			size: 1.142,
			power: .27
		});
		p.chips(q, hit, 63, {
			spread: .384,
			rise: 6.561,
			size: .13,
			speed: 3.161
		});
		fx.on((f) => {
			const hot = kick(f - hit, 3.623);
			spot(q, 8.662 * bell(f - hit - .112, 1.713) + 1.643 * hot, 2.148);
			fx.lamp(i, point(x, z, .328), 1.914, hue, .363 * kick(f - hit, 15) + 2.483 * hot);
		});
	}
	function cleave(x0, z0, x1, z1, open, delay, k, slot) {
		const m = seam(fx, 66);
		const normal = point(z1 - z0, -(x1 - x0), 0).normalize();
		const start = point(x0, z0), end = point(x1, z1);
		const jitter = Array.from({ length: 67 }, () => r() - .5);
		const mid = start.clone().lerp(end, .486);
		const bulb = k % 2 === 0 ? green : lilac;
		for (let j = 0; j < 14; j++) {
			const t = r(), a = start.clone().lerp(end, t), fire = open + delay * t;
			p.chips(a, fire, 4, {
				size: .131,
				rise: 5.837,
				speed: 2.163,
				delay: 5.462,
				life: 1.83
			});
			p.burst(a, fire + .52, 7, {
				size: .018,
				rise: 4.773,
				speed: 1.786,
				delay: 11.14,
				power: .867,
				life: 1.271,
				tint: j % 2 === 0 ? lilac : green,
				g: 6.84
			});
			if (j % 3 === 0) p.haze(a, fire, 6, {
				tint: [
					.371,
					.441,
					.417
				],
				power: .093,
				life: 1.777,
				rise: 1.361,
				speed: 1.138,
				size: 1.143,
				delay: 5.61
			});
		}
		fx.on((f) => {
			const slide = smooth(open - .32, open + 4, f);
			m.m.visible = slide > .01;
			if (!m.m.visible) return;
			const flash = kick(f - open, 6.6);
			m.m.u.power.value = .854 + 1.213 * flash + .553 * bell(f - 99 - k, 9.776);
			m.move((t, j) => {
				const h = f - open - t * delay;
				const u = smooth(-1.42, 3.76, h);
				const warp = kick(h, 5.741) * Math.sin(h * .703);
				const len = windowed(0, .217, .86, 1, t);
				const size = Math.max(6e-4, u * (.948 + .366 * warp) * (.26 + .74 * len));
				const w = (.162 + .027 * jitter[j]) * size;
				return {
					center: start.clone().lerp(end, t).addScaledVector(normal, .041 * jitter[j]),
					normal,
					width: w,
					y: fx.u.uIntegrated.value > .5 ? -.732 + size * .304 : -.097 + size * (.151 + .128 * warp + .039 * Math.sin(t * 17)),
					depth: .631 + .431 * size
				};
			});
			fx.lamp(slot, mid.clone().add(V(0, .211, 0)), 1.937, bulb, slide * (.413 + .341 * flash));
		});
	}
	cleave(-1, 2.64, -1, 5.27, 68, 9, 0, 4);
	cleave(-1, -.55, -1, -4.69, 72, 8.41, 1, 5);
	cleave(1, 2.641, 1, 5.51, 76, 11, 2, 6);
	cleave(1, .47, 1, -4.93, 80, 7.89, 3, 7);
	cleave(-1, 2.594, 1, 2.594, 84.25, 4.41, 4, 8);
	cleave(1, .519, -1, .519, 90.32, 4.9, 5, 9);
	cleave(-1, 2.62, -1, -.63, 96, 6.149, 6, 10);
	cleave(1, .539, 1, 2.73, 101.62, 3.26, 7, 11);
	for (const [x, z, f] of [
		[
			0,
			2.59,
			85
		],
		[
			0,
			.52,
			91
		],
		[
			.064,
			1.622,
			103
		]
	]) {
		const q = point(x, z, .114);
		fx.hit(f, "collapse", q, 1.963);
		p.chips(q, f, 31, {
			spread: .754,
			speed: 3.877,
			rise: 7.267,
			size: .196,
			delay: 3.146
		});
	}
	p.build([
		.092,
		.101,
		.098
	], .09);
}

// source/iii/fx/bronze.mjs
function bronze(fx) {
	const cup = group(fx.root, "Vesper");
	const body = metal(fx, cup, revolve([
		[.914, 0],
		[1.082, 0],
		[1.105, .018],
		[1.104, .04],
		[1.094, .05],
		[1.09, .072],
		[1.074, .106],
		[1.038, .166],
		[1.031, .199],
		[1.034, .229],
		[1.008, .249],
		[.961, .292],
		[.922, .343],
		[.883, .409],
		[.858, .43],
		[.82, .557],
		[.798, .652],
		[.785, .711],
		[.776, .73],
		[.751, .874],
		[.727, 1.01],
		[.714, 1.146],
		[.706, 1.282],
		[.704, 1.36],
		[.706, 1.441],
		[.703, 1.54],
		[.691, 1.657],
		[.681, 1.712],
		[.653, 1.764],
		[.627, 1.803],
		[.578, 1.844],
		[.523, 1.882],
		[.473, 1.907],
		[.371, 1.933],
		[.34, 1.946],
		[.328, 1.97],
		[.21, 1.98],
		[.025, 1.984],
		[.025, 1.843],
		[.26, 1.816],
		[.443, 1.771],
		[.531, 1.696],
		[.572, 1.592],
		[.591, 1.477],
		[.592, 1.3],
		[.611, 1.027],
		[.667, .687],
		[.701, .552],
		[.78, .342],
		[.853, .2],
		[.904, .098],
		[.914, 0]
	], 128), [
		[
			.557,
			.334,
			.149
		],
		.337,
		.87
	], {
		filigree: 1,
		cut: .21,
		wear: .96,
		defines: { BELL: 1 }
	});
	const edges = [];
	for (const [h, d, w] of [
		[
			.018,
			1.094,
			.014
		],
		[
			.049,
			1.088,
			.011
		],
		[
			.193,
			1.033,
			.021
		],
		[
			.217,
			1.029,
			.014
		],
		[
			.387,
			.89,
			.019
		],
		[
			.414,
			.873,
			.012
		],
		[
			.426,
			.865,
			.007
		],
		[
			.555,
			.823,
			.0037
		],
		[
			.688,
			.787,
			.014
		],
		[
			.717,
			.782,
			.016
		],
		[
			.78,
			.773,
			.012
		],
		[
			1.316,
			.703,
			.017
		],
		[
			1.36,
			.706,
			.008
		],
		[
			1.404,
			.704,
			.009
		],
		[
			1.585,
			.702,
			.012
		],
		[
			1.637,
			.692,
			.019
		],
		[
			1.681,
			.686,
			.008
		],
		[
			1.965,
			.339,
			.024
		]
	]) edges.push(torus(d, w, h, 0, tau, 100, 6));
	for (const [h, d, n, r] of [
		[
			.749,
			.783,
			109,
			.018
		],
		[
			1.379,
			.708,
			108,
			.014
		],
		[
			1.61,
			.701,
			108,
			.016
		]
	]) for (let j = 0; j < n; j++) edges.push(bake(new T.SphereGeometry(r, 7, 5), polar(d, j * tau / n, h)));
	const trim = metal(fx, cup, batch(edges), [
		[
			.747,
			.481,
			.23
		],
		.237,
		.927
	], {
		cut: .24,
		wear: .723,
		defines: { BELL: 1 }
	});
	const motif = [];
	for (const phi of [0, tau * .25]) {
		const path = [
			[-.231, 1.95],
			[-.253, 2.112],
			[-.309, 2.189],
			[-.231, 2.257],
			[-.178, 2.332],
			[0, 2.349],
			[.178, 2.332],
			[.231, 2.257],
			[.309, 2.189],
			[.253, 2.112],
			[.231, 1.95]
		].map(([x, h]) => V(x, h, 0).applyAxisAngle(V(0, 1, 0), phi));
		motif.push(wire(path, .053, 43, 7));
		for (const s of [-1, 1]) {
			const q = V(.286 * s, 2.189, 0).applyAxisAngle(V(0, 1, 0), phi);
			motif.push(bake(new T.OctahedronGeometry(.086), q, [
				0,
				phi,
				0
			]));
		}
	}
	motif.push(revolve([
		[.246, 1.947],
		[.298, 1.952],
		[.309, 1.993],
		[.283, 2.017],
		[.167, 2.022],
		[0, 2.023]
	], 56));
	metal(fx, cup, batch(motif), [
		[
			.356,
			.198,
			.077
		],
		.328,
		.887
	], {
		wear: .894,
		defines: { BELL: 1 }
	});
	const clapper = group(cup, "Clapper");
	clapper.position.y = 1.493;
	const hammer = metal(fx, clapper, revolve([
		[.021, -1.981],
		[.068, -1.953],
		[.077, -1.901],
		[.053, -1.871],
		[.054, -1.849],
		[.093, -1.836],
		[.142, -1.79],
		[.163, -1.713],
		[.136, -1.636],
		[.08, -1.566],
		[.056, -1.548],
		[.043, -.345],
		[.069, -.21],
		[.082, 0]
	], 42), [
		[
			.442,
			.234,
			.071
		],
		.269,
		.848
	], { cut: 1.73 });
	const inner = metal(fx, cup, torus(.945, .013, .041, 0, tau, 88, 9), "gold", { cut: 2.87 });
	const flash = flare(fx, [
		1,
		.648,
		.221
	], .318, -.196);
	cup.scale.setScalar(1.274);
	fx.on((f) => {
		const arc = keys(f, [
			[0, .026],
			[6, -.012],
			[14, .296],
			[22, .413],
			[34, .22],
			[40, .044],
			[45, .117],
			[53, .368],
			[62, .423],
			[79, .334],
			[86, .156],
			[93, .113],
			[99, .059],
			[106, .316],
			[111, .397],
			[120, .304],
			[130, .154]
		]);
		const t = ramp(89, 99, f);
		const heat = bell(f - 13.1, 1.792) + bell(f - 41.9, 1.763) + .61 * bell(f - 97, 2.418);
		const rise = keys(f, [
			[0, 1.061],
			[7, 1.184],
			[13, .691],
			[23, 1.325],
			[39, 1.081],
			[42, .812],
			[52, 1.338],
			[68, 1.384],
			[83, 1.216],
			[89, 1.384]
		]);
		const x = keys(f, [
			[0, 0],
			[8, .036],
			[16, -.409],
			[22, -.147],
			[34, .671],
			[42, 1.434],
			[57, 1.865],
			[77, 1.815],
			[92, 2.041],
			[101, 2.161],
			[115, 2.019],
			[134, 1.845]
		]);
		const z = keys(f, [
			[0, -.241],
			[16, -.557],
			[24, -.41],
			[42, -.692],
			[59, -.794],
			[83, -.644],
			[99, -.698],
			[120, -.734]
		]);
		const sink = keys(f, [
			[98, 0],
			[104, .926],
			[112, 1.593],
			[118, 2.021],
			[127, 3.285],
			[132, 4.07]
		]);
		cup.position.set(x, rise - 1.548 * t * t - sink, z);
		cup.visible = f < 131.5;
		cup.rotation.set(-.102 - smooth(2, 18, f) * .438 + .073 * Math.sin(f * .114) * smooth(10, 37, f) + smooth(79, 95, f) * .231, .107 + .108 * Math.sin(f * .063), -arc, "ZXY");
		clapper.rotation.z = .151 * Math.sin(f * .273 + .13) + .239 * bell(f - 13, 3.112) - .287 * bell(f - 42, 3.383);
		clapper.rotation.x = .281 * Math.sin(.215 * f + .47);
		body.u.heat.value = trim.u.heat.value = heat * .36;
		hammer.u.heat.value = inner.u.heat.value = heat;
		const sphere = V(0, -1.951, 0).applyQuaternion(clapper.quaternion).add(clapper.position).multiplyScalar(1.274).applyQuaternion(cup.quaternion).add(cup.position);
		flash(sphere, .358 + heat * 4.191, .617 + .513 * heat);
		fx.lamp(0, sphere, 2.076, [
			1,
			.475,
			.143
		], heat * 1.44);
	});
}

// source/iii/fx/afterbell.mjs
const poolData = [
	[
		-3.421,
		3.954,
		53.6,
		84.4,
		1.287,
		.167
	],
	[
		-2.678,
		2.975,
		50.8,
		85.7,
		2.146,
		.209
	],
	[
		-1.738,
		2.33,
		48.4,
		87.3,
		2.814,
		.216
	],
	[
		-.841,
		1.657,
		46.5,
		88.6,
		2.311,
		.188
	],
	[
		0,
		.972,
		44.3,
		89.9,
		1.896,
		.177
	],
	[
		.766,
		.354,
		42.8,
		90.8,
		1.422,
		.146
	],
	[
		1.521,
		-.372,
		41.5,
		92,
		.797,
		.107
	]
];
const origin = V(2.111, .009, -.689);
const rose = [
	.912,
	.412,
	.473
];
const coral = [
	.43,
	.118,
	.157
];
const spark = [
	1.764,
	1.212,
	1.289
];
function pond(fx) {
	const plane = grid(fx.displaceWater ? 286 : 2, fx.displaceWater ? 264 : 2, (s, t) => {
		const x = s * 2 - 1, z = t * 2 - 1;
		return fx.displaceWater ? V(x * 10.91 + x ** 9 * 43, 0, z * 11.33 + z ** 9 * 46) : V(x * 12, 0, z * 12);
	}, true);
	const pools = poolData.map(([x, z, t, end]) => new T.Vector4(x, z, t, end));
	fx.lake = fx.draw(plane, "lake.vert", "lake.frag", {
		pools,
		mirrorMap: null,
		mirrorPV: new T.Matrix4()
	}, "glass", {
		order: -3,
		cast: false,
		reflect: false
	});
	fx.lake.name = "Vesper lake";
	fx.on(() => {
		fx.lake.material.depthWrite = Boolean(fx.u.uIntegrated.value);
	});
}
function lightLine(fx, p, r) {
	const cables = [];
	for (let j = 0; j < 6; j++) {
		const strand1 = strand(fx, 151, 5);
		const m = fx.draw(strand1.g, "mesh.vert", "ripple.frag", {
			opacity: 0,
			phase: j
		}, "add", { order: 16 });
		cables.push({
			m,
			strand1
		});
	}
	const flareLine = flare(fx, cream, .419, -.43, false);
	const far = V(-5.513, .19, 4.411), near = V(5.971, .29, -3.92);
	function travel(t) {
		const a = near.clone().lerp(far, t);
		a.y = .172 + .08 * Math.sin(t * 8.47);
		return a;
	}
	for (let j = 0; j < 320; j++) {
		const t = r();
		p.burst(travel(t), 101.14 + 6.125 * t, 1, {
			life: .441,
			rise: 2.115,
			size: .014,
			tint: cream,
			speed: .951,
			g: 9.91,
			power: 3.117
		});
	}
	fx.on((f) => {
		const cut = windowed(100.29, 103, 109, 116, f);
		const end = travel(ramp(100.291, 105.12, f));
		flareLine(end, cut * 3.82, 1.154);
		cables.forEach(({ m, strand1 }, j) => {
			const age = f - 100.71 - j * .315;
			m.visible = age > .01 && age < 18.722;
			if (!m.visible) return;
			const ratio = windowed(-1, 1.34, 6.61, 16.711, age);
			const lead = ramp(0, 4.61, age);
			const offset = ramp(4.017, 17.73, age);
			m.u.opacity.value = ratio * (j ? .696 : 1.645);
			strand1.bend((t) => {
				const u = lerp(offset, lead, t);
				const q = travel(u), h = Math.sin(Math.PI * t);
				if (j) {
					const phi = .904 * age + (13.17 + 2.84 * j) * u + j * 1.937 + .762 * Math.cos(31.44 * u + 3 * j);
					const height = .038 + .824 * (1 - Math.exp(-age * .062)) * Math.sin(j * 4.152);
					q.y += height * (.251 + Math.cos(phi * .63) * .71) * h;
					q.x += height * Math.sin(phi) * h;
					q.z += height * Math.cos(phi) * h;
				}
				return q;
			}, (t) => (j ? .008 : .025) * windowed(0, .17, .88, 1, t) * (.77 + .21 * Math.cos(14 * t + j + age)));
		});
	});
}
function afterbell(fx) {
	const p = spray(fx, 882), r = seed(613), jets = surge(fx, 1961);
	pond(fx);
	bronze(fx);
	for (const [x, z, n, speed] of [[
		-.381,
		.147,
		13,
		6.22
	], [
		1.25,
		-.24,
		42,
		4.73
	]]) {
		const point = V(x, .023, z);
		fx.hit(n, "resonance", point, .38).waveSpeed = speed;
		for (let i = 0; i < 763; i++) {
			const a = r() * tau, u = .043 + r() * .982;
			const q = polar(speed * u + .078 * r(), a, .029).add(point);
			p.burst(q, n + 24 * u, 1, {
				tint: cream,
				life: .233,
				size: .015 + .012 * r(),
				power: 3.392,
				speed: .31,
				rise: .91 + r() * .716,
				g: 8.727,
				delay: 1.876,
				stretch: .0032,
				bounce: 0
			});
		}
	}
	for (const [j, [x, z, n, end, peak, radius]] of poolData.entries()) {
		const q = V(x, 0, z);
		const jet = fx.draw(grid(46, 65, () => V(), true), "jet.vert", "jet.frag", {
			peak,
			radius,
			rise: 0,
			burst: 0,
			phase: j * 4.96
		}, "blend", { order: 8 });
		jet.position.copy(q);
		const flareSpot = flare(fx, [
			1,
			.37,
			.27
		], .131);
		fx.hit(n, "geyser", q, .614);
		fx.on((f) => {
			const height = (1 - (1 - ramp(n - .82, n + 8.611, f)) ** 2.34) * (1 + .063 * bell(f - n - 6.24, 2.776) + .021 * Math.sin(f * .738 + j));
			const fall = ramp(end - .815, end + 9.712, f);
			const rise = height * (1 - fall * fall);
			jet.visible = rise > .016;
			jet.u.rise.value = rise;
			jet.u.burst.value = smooth(end - 5.8, end + 6.774, f);
			const glow = rise * .214 + .376 * bell(f - n - 1.45, 2.85) + .477 * bell(f - end - 5, 2.708);
			fx.lamp(1 + j, q.clone().add(V(0, .249, 0)), 1.418, rose, glow);
			flareSpot(q, glow, 1.432);
		});
		for (let i = 0; i < 293; i++) {
			const a = r() * tau, s = r();
			const t = n + 5.42 + r() * (end - n - 1.64);
			const pos = polar(radius * (.71 + r() * .36), a, peak * (1 - (1 - s) ** 2.012) + .013).add(q);
			p.point(2, t, .228 + r() * .499, pos, polar(.313 + r() * .913, a, r() * 2.061), .008 + .026 * r() ** 2, r() > .5 ? spark : rose, .884, 9.91, .131, 0, .0036);
		}
		for (const [f, height] of [
			[n, .38],
			[end - .531, .636],
			[end + 4.233, .671]
		]) {
			for (let i = 0; i < 16; i++) {
				const a = tau * (i + r()) / 16;
				jets.arc(polar(radius * .67, a).add(q), f + r() * 3.372, polar(.671 + r() * 1.932, a), .031 + r() ** 2 * height, .076 + .207 * r(), r() > .5 ? rose : coral, .788, 1.238, 16.91);
			}
			p.burst(q, f, 121, {
				mode: 2,
				tint: rose,
				life: .817,
				power: .953,
				speed: 1.878,
				rise: height * 6.59,
				g: 13.55,
				delay: 5.19,
				size: .024
			});
			p.haze(q, f, 12, {
				size: .617,
				life: .841,
				rise: .687,
				tint: rose,
				power: .16,
				delay: 3.126
			});
		}
		for (let i = 0; i < 8; i++) {
			const a = i * tau / 8 + r() * .571;
			const atRim = polar(radius * .851, a, peak * (.731 + .163 * r())).add(q);
			jets.arc(atRim, n + 4.97 + r() * (end - n - 3.5), polar(.184 + r() * .37, a), .037 + r() * .109, .031 + r() * .064, rose, .594, .941, 3.6);
		}
		for (let i = 0; i < 27; i++) {
			const a = r() * tau;
			jets.arc(polar(.088, a, peak * .673 * r()).add(q), end - 2 + r() * 4.41, polar(.163 + r() * 1.736, a), .117 + r() * .611, .063 + .142 * r(), rose, .904, 1, 15.36);
		}
	}
	for (let i = 0; i < 184; i++) {
		const a = tau * (i + r()) / 184;
		const base = polar(.73 + r() * .454, a, .021).add(origin);
		const speed = 1.317 + r() * 3.395;
		const high = (.677 + .541 * r() + .58 * Math.sin(a * 4.31 + 1.6) ** 2) * (1 - .626 * Math.max(0, Math.cos(a)));
		const n = 95.89 + (nudge(a) + .677 * Math.sin(a * 7.26)) + 3 * r();
		jets.arc(base, n, polar(speed, a), high * (.16 + .953 * r() ** 1.763), .159 + .566 * r(), r() > .49 ? rose : coral, .622, .795, 14.69);
		if (i % 3 === 0) jets.arc(base, n + 4.193, polar(speed * .58, a), .536 * high, .281 + .457 * r(), rose, .797, 1.274, 13.316);
		for (let j = 0; j < 21; j++) {
			const t = n + .83 + 7.48 * r(), v = polar(speed * (.481 + .726 * r()), a + r() * .157, (1.23 + 5.611 * r()) * high);
			p.point(2, t, .55 + r() * .71, base, v, .007 + .022 * r() ** 2, r() < .44 ? rose : spark, .888, 14.791, .442, 0, .00331);
		}
		if (i % 4 === 0) p.haze(base, n + 4.53, 4, {
			size: .641 + 1.19 * r(),
			rise: 2.32,
			tint: rose,
			power: .038,
			life: 1.03,
			wind: polar(1.51, a)
		});
	}
	function nudge(a) {
		return 3.63 * (1 - .5 * (Math.sin(a + 1.162) + 1));
	}
	fx.hit(98, "plunge", origin, 2.19);
	fx.hit(103, "cleave", V(-.757, 0, 1.38), 3.639);
	lightLine(fx, p, r);
	jets.build();
	p.build();
}

// source/iii/fx/chain.mjs
function solve(start, end, n, sign, span) {
	const h = 1 / 120, substeps = 5;
	const path = [], prev = [], out = [];
	const side = V(end(0).z - start.z, 0, start.x - end(0).x).normalize().multiplyScalar(sign);
	for (let j = 0; j <= n; j++) {
		const u = j / n;
		const p = start.clone().lerp(end(0), u).addScaledVector(side, .69 * Math.sin(tau * u) * Math.sin(Math.PI * u));
		p.y += .35 * Math.sin(Math.PI * u * 2.3) * Math.sin(Math.PI * u);
		path.push(p);
		prev.push(p.clone());
	}
	const snap = Math.floor(n * .47), d = V(), jerk = V();
	const length = span / n;
	for (let k = 0; k <= 600; k++) {
		const f = k / substeps;
		const dest = end(f);
		const broken = f >= 84.2;
		const rest = length * (1 + .061 * (1 - sat(f / 26)) - .018 * sat((f - 14) / 22));
		for (let j = 1; j < n; j++) {
			const p = path[j], last = prev[j], u = j / n;
			d.subVectors(p, last).multiplyScalar(.985);
			last.copy(p);
			if (k === 421) {
				const direction = j <= snap ? -1 : 1;
				jerk.subVectors(dest, start).setY(0).normalize().multiplyScalar(2.4 * direction);
				jerk.addScaledVector(side, sign * (j <= snap ? -3.7 : 3.1)).y = 5.53;
				d.addScaledVector(jerk, h * bell(j - snap, 5.5));
			}
			if (f < 24) d.addScaledVector(side, h * h * 19 * (1 - f / 24) * Math.sin(7.7 * u - f * .113));
			p.add(d);
			p.y -= h * h * 12.9;
		}
		path[n].copy(dest);
		for (let pass = 0; pass < 22; pass++) {
			for (let l = 0; l < n; l++) {
				const j = pass % 2 ? l : n - 1 - l;
				if (broken && j === snap) continue;
				const a = path[j], b = path[j + 1];
				d.subVectors(b, a);
				const t = (1 - rest / Math.max(1e-4, d.length())) * (j === 0 || j === n - 1 ? 1 : .5) * .954;
				if (j !== 0) a.addScaledVector(d, t);
				if (j !== n - 1) b.addScaledVector(d, -t);
			}
			for (let j = 1; j < n; j++) if (path[j].y < .065) {
				const p = path[j], last = prev[j];
				if (pass === 0) {
					last.x = .34 * last.x + .66 * p.x;
					last.z = .34 * last.z + .66 * p.z;
					last.y = .065 - (last.y - .065) * .177;
				}
				p.y = .065;
			}
		}
		const data = new Float32Array((n + 1) * 3);
		path.forEach((p, j) => p.toArray(data, j * 3));
		out.push(data);
	}
	return {
		out,
		snap
	};
}
function chains(fx, specs) {
	let total = 0;
	const waves = specs.map(({ base, end, sign, birth, span }) => {
		const len = end(76).distanceTo(base) * 1.006;
		const n = Math.round(len / .207);
		total += n;
		return {
			...solve(base, end, n, sign, len),
			n,
			birth,
			span,
			hot: flare(fx, cream, .52, -.28, false)
		};
	});
	const geo = oval(.082, .139, .028, 24, 8);
	const heat = attribute(geo, "data", new Float32Array(total * 4), 4, true).getAttribute("data");
	const mat = metal(fx, fx.root, geo, [
		[
			.336,
			.189,
			.087
		],
		.284,
		.843
	], { defines: {
		LINK: 1,
		USE_ATTR: 1
	} });
	mat.removeFromParent();
	const chain = fx.attach(new T.InstancedMesh(geo, mat.material, total));
	chain.instanceMatrix.setUsage(T.DynamicDrawUsage);
	const link = new T.Object3D();
	const dir = V(), right = V(), z = V(), basis = new T.Matrix4(), a = V(), b = V(), tmp = V();
	function orient(p, q, i, spin, s) {
		dir.subVectors(q, p).normalize();
		if (dir.lengthSq() < .1) dir.copy(up);
		right.crossVectors(dir, Math.abs(dir.z) > .994 ? up : front).normalize();
		z.crossVectors(right, dir);
		basis.makeBasis(right, dir, z);
		link.quaternion.setFromRotationMatrix(basis);
		link.rotateY(spin);
		link.position.copy(p).lerp(q, .5);
		link.scale.set(1, s, 1);
		link.updateMatrix();
		chain.setMatrixAt(i, link.matrix);
	}
	fx.on((f) => {
		let k = 0;
		const sample = Math.min(599.999, f * 5), index = Math.floor(sample);
		for (const { n, out, snap, birth, span, hot } of waves) {
			const u = (f - birth) / span;
			const get = (p, j) => p.fromArray(out[index], j * 3).lerp(tmp.fromArray(out[index + 1], j * 3), sample - index);
			get(a, 0);
			let high = 0;
			for (let j = 0; j < n; j++) {
				get(b, j + 1);
				const e = bell((j + .5) / n - u, .094);
				const d = bell(f - 84.5, 2.21) * .8 * bell(j - snap, 4);
				heat.setX(k, e + d);
				if (e > high) {
					high = e;
					hot(a, e * 1.25, .63);
				}
				const idx = j === snap && f > 84.15 ? j - 1 : j;
				if (idx !== j) get(b, j - 1);
				orient(a, b, k, j * Math.PI * .5 + .271 + .236 * Math.sin(.83 * j + f * .078) + Math.max(0, f - 84) * .127 * Math.exp(-.097 * Math.max(0, f - 84)) * Math.sin(j), Math.min(1.41, Math.max(.74, a.distanceTo(b) / .203)));
				if (idx !== j) get(b, j + 1);
				a.copy(b);
				k++;
			}
			if (high < .01) hot(a, 0, 0);
		}
		chain.instanceMatrix.needsUpdate = true;
		heat.needsUpdate = true;
	});
}

// source/iii/fx/crown.mjs
const R = 1.416;
const quarters = [
	[
		-1,
		-1,
		.233,
		.477,
		39,
		15
	],
	[
		1,
		-1,
		.768,
		.477,
		45,
		15
	],
	[
		1,
		1,
		.757,
		.87,
		50,
		22
	],
	[
		-1,
		1,
		.234,
		.882,
		54,
		22
	]
];
function pieceScale(f) {
	return .732 + .268 * smooth(4, 36, f);
}
function pose(i, f) {
	const [x, z] = quarters[i];
	const spread = 1 - smooth(z === 1 ? 6 : 11, z === 1 ? 17 : 29, f);
	const pull = 1 - smooth(x === -1 ? 21 : 26, x === -1 ? 32 : 36, f);
	const fall = ramp(78.32, 84.18, f);
	const lift = smooth(33, 77, f) * .174;
	const height = 2.58 + .41 * smooth(14, 39, f) + lift + .096 * Math.sin(.092 * f + i * .78) * spread;
	const y = lerp(height, .82, fall ** 2.57) + .102 * kick(f - 84.2, 4.423) * Math.sin((f - 84.2) * 1.53);
	return V(x * (.718 * spread + .022 * bell(f - 17, 4)), y, z * .811 * pull);
}
function sculptBlade(a) {
	const cross = [
		[1, 0],
		[.78, .059],
		[0, .103],
		[-.78, .059],
		[-1, 0],
		[-.76, -.063],
		[0, -.102],
		[.76, -.063],
		[1, 0]
	];
	function profile(u, t, depth) {
		const width = .187 * (1 - t ** 1.28) + .365 * (1 - Math.min(1, t * 3.7) ** .46) ** 2 + .038 * Math.exp(-(((t - .313) * 31) ** 2));
		return polar(R + depth * (1 - t ** 1.84), a + width * u / R, -2.048 * t + .023);
	}
	const body = grid(8, 33, (u, t, j) => profile(cross[j][0], t, cross[j][1])).toNonIndexed();
	body.computeVertexNormals();
	const detail = [];
	for (const side of [-1, 1]) {
		const along = Array.from({ length: 24 }, (_, i) => profile(side * .74, i / 29, .064));
		detail.push(wire(along, .012, 28, 5));
	}
	const jewel = [
		[0, .011],
		[-.49, .087],
		[0, .177],
		[.49, .087]
	].map(([u, t]) => profile(u, t, .101));
	detail.push(wire(jewel, .017, 22, 5, true), bake(new T.OctahedronGeometry(.093), profile(0, .086, .111), [
		0,
		a,
		0
	], [
		.651,
		1.28,
		.24
	]));
	return {
		body,
		detail
	};
}
function section(fx, i) {
	const [x, z] = quarters[i], a = Math.atan2(x, z), start = a - tau / 8 + .003, end = a + tau / 8 - .003;
	const piece = group(fx.root, "Collar " + (i + 1));
	const body = metal(fx, piece, arcBand(start, end, 1.3339999999999999, 1.482, 0, .569), "iron", { cut: .066 });
	const relief = [arcBand(start, end, 1.3239999999999998, 1.5, .508, .583), arcBand(start, end, 1.335, 1.5, -.011, .054)];
	for (const h of [.061, .49]) relief.push(torus(1.492, .015, h, start, end - start, 48, 7));
	const tips = [];
	const loop = polar(1.464, a, .479);
	relief.push(bake(oval(.131, .221, .046), loop, [
		0,
		a - Math.PI * .5,
		.281
	]));
	relief.push(bake(new T.SphereGeometry(.079, 12, 8), polar(1.5, a, .144)));
	for (const side of [-1, 1]) {
		const center = a + side * tau / 16;
		const { body: blade, detail } = sculptBlade(center);
		const peak = metal(fx, piece, blade, [
			[
				.186,
				.089,
				.039
			],
			.279,
			.872
		], { defines: { SPIKE: 1 } });
		const trim = metal(fx, piece, batch(detail), "bronze", { defines: { SPIKE: 1 } });
		const tip = polar(R, center, -2.023);
		tips.push({
			peak,
			trim,
			tip,
			flash: flare(fx, amber, .123)
		});
		for (const dir of [-1, 1]) {
			let line = [];
			for (let j = 0; j < 38; j++) {
				const t = j / 37, phi = t * tau * 1.17;
				const h = .259 + .177 * Math.cos(phi - .89) * (1 - .872 * t);
				const q = .343 * Math.sin(phi - .89) * (1 - .737 * t) + .266;
				line.push(polar(1.4969999999999999, center + dir * q / R, h));
			}
			relief.push(wire(line, .017, 42, 6));
		}
		const motif = [];
		for (const [u, h] of [
			[-.088, .261],
			[0, .461],
			[.088, .261],
			[0, .094],
			[-.088, .261]
		]) motif.push(polar(1.508, center + u / R, h));
		relief.push(wire(motif, .017, 24), bake(new T.OctahedronGeometry(.058), polar(1.508, center, .261), [
			0,
			center,
			0
		], [
			.84,
			1.42,
			.42
		]));
		for (let j = 0; j < 15; j++) relief.push(bake(new T.SphereGeometry(.019, 6, 4), polar(1.4989999999999999, center + (j / 15 - .5) * tau / 8, .453)));
	}
	const trim = metal(fx, piece, batch(relief), [
		[
			.577,
			.32,
			.15
		],
		.232,
		.922
	], {
		cut: .062,
		wear: .81
	});
	const cap0 = flare(fx, amber, .33), cap1 = flare(fx, amber, .33);
	fx.on((f) => {
		piece.position.copy(pose(i, f));
		piece.scale.set(pieceScale(f), .847 + .153 * smooth(4, 35, f), pieceScale(f));
		body.u.heat.value = trim.u.heat.value = kick(f - 84, 14);
		const heat = 1 - smooth(13, 36, f);
		cap0(polar(R * pieceScale(f), start, .27).add(piece.position), 1.341 * heat, .62);
		cap1(polar(R * pieceScale(f), end, .27).add(piece.position), 1.341 * heat, .62);
		for (let j = 0; j < tips.length; j++) {
			const { peak, trim, tip, flash } = tips[j];
			const power = .692 + .067 * smooth(18, 39, f) + .218 * smooth(49 + 2.87 * (i * 2 + j), 54 + 2.88 * (i * 2 + j), f) + .117 * bell(f - 80, 4);
			peak.u.heat.value = trim.u.heat.value = power;
			peak.scale.y = trim.scale.y = .62 + .38 * smooth(2, 41, f);
			flash(tip.clone().multiply(V(pieceScale(f), peak.scale.y * piece.scale.y, pieceScale(f))).add(piece.position), .83 * power * windowed(-2, 1, 81, 84.1, f), .54);
		}
	});
	return {
		socket: (f) => pose(i, f).add(polar(1.5759999999999998 * pieceScale(f), a, .478 * (.847 + .153 * smooth(4, 35, f)))),
		tips,
		ends: [start, end]
	};
}
function crown(fx) {
	const { at } = fx.view, p = spray(fx, 898), r = seed(709), traces = cuts(fx, amber), fissures = cuts(fx, [
		1,
		.205,
		.016
	], 789);
	const links = [];
	quarters.forEach(([x, z, u, v, birth, span], i) => {
		const base = at(u, v, .009);
		const { socket, ends } = section(fx, i);
		const flash = flare(fx, cream, .37);
		const pull = flare(fx, amber, .37);
		const sign = x * z;
		links.push({
			base,
			end: socket,
			birth,
			span,
			sign
		});
		const start = base.clone();
		p.burst(start, -3, 119, {
			speed: 1.17,
			rise: 5.3,
			power: 4.64,
			life: .663,
			delay: 5,
			size: .024,
			stretch: .021
		});
		p.burst(start, 1, 54, {
			speed: .39,
			rise: 4.2,
			power: 1.41,
			life: .564,
			delay: 24
		});
		p.haze(start, 0, 12, {
			size: .57,
			speed: .42,
			life: 2.01,
			rise: 1.37,
			delay: 19
		});
		p.haze(start, birth - 1, 7, {
			size: .58,
			speed: .31,
			life: 1.529,
			rise: 1.41,
			delay: 6
		});
		p.burst(start, birth, 47, {
			tint: amber,
			power: 2.55,
			speed: .73,
			rise: 3.6,
			size: .017,
			delay: 2
		});
		p.chips(start, 0, 16, {
			size: .063,
			speed: 1.04,
			rise: 2.38,
			life: 4.94
		});
		for (let j = 0; j < 7; j++) traces.cut(base, base.clone().add(polar(.19 + .492 * r(), j * tau / 7 + r() * .66)), 0, 2, .081 + r() * .056, .057);
		for (const a of ends) for (let j = 0; j < 82; j++) {
			const f = -3 + r() * 32;
			const q = pose(i, f).add(polar(R * pieceScale(f), a, .36 * r()));
			p.burst(q, f, 1, {
				speed: 1.03,
				rise: 1.07,
				power: 1.83,
				life: .288,
				delay: .237,
				g: 9.8,
				stretch: .014,
				size: .019
			});
		}
		fx.on((f) => {
			const glow = .18 + 1.46 * kick(f, 7) + .59 * kick(f - birth, 6.5) + .38 * kick(f - 84, 9.3);
			fx.lamp(i, base.clone().add(V(0, .21, 0)), .92, amber, glow * .961);
			flash(base, glow * 2.411, 1.172);
			pull(socket(f), bell(f - birth - span, 3.76) * 1.7, .761);
		});
	});
	chains(fx, links);
	const hot = traces.create();
	for (const [j, f] of [
		16,
		29,
		36
	].entries()) for (const side of [-1, 1]) {
		const q = j < 2 ? V(0, 3.17, (j ? -1 : 1) * 1.8459999999999999) : V(side * R, 3.31, 0);
		p.burst(q, f - .72, 94, {
			speed: 1.46,
			rise: 2.34,
			direction: V(side * 1.53, .23, .51),
			power: 2.09,
			size: .018,
			life: .589
		});
	}
	for (let i = 0; i < 8; i++) {
		const a = (i + .5) * tau / 8;
		const vent = polar(R, a, .012);
		for (let j = 0; j < 67; j++) {
			const f = 39 + 41 * r();
			const q = polar(R, a, pose(0, f).y - 2.02);
			p.burst(q, f, 1, {
				speed: .32,
				rise: .14,
				power: 1.48,
				size: .011,
				life: .48,
				spread: .044,
				stretch: .019
			});
		}
		p.burst(vent, 83.41, 119, {
			speed: 4.51,
			rise: 5.18,
			size: .014,
			power: 2.94,
			stretch: .017,
			direction: polar(3.55, a, 1.06),
			life: .89
		});
		p.burst(vent, 84, 54, {
			speed: 2.05,
			rise: 6.99,
			size: .016,
			power: 2.27,
			stretch: .015,
			life: 1.32,
			g: 11
		});
		p.haze(vent, 83.92, 22, {
			speed: 1.56,
			rise: 2.88,
			size: 1.16,
			life: 1.943,
			wind: polar(.94, a),
			power: .112,
			tint: [
				.211,
				.136,
				.081
			]
		});
		p.haze(vent, 86, 16, {
			speed: 1.29,
			rise: 2.47,
			size: 1.51,
			life: 1.613,
			wind: polar(2.12, a),
			power: .095,
			tint: [
				.089,
				.083,
				.081
			]
		});
		p.chips(vent, 83.88, 27, {
			speed: 3.55,
			rise: 6.92,
			size: .182,
			wind: polar(1.78, a),
			life: 2.36
		});
		p.chips(vent, 84.29, 11, {
			speed: 1.89,
			rise: 3.87,
			size: .137,
			life: 3.41
		});
	}
	for (let i = 0; i < 10; i++) {
		const a = i * tau / 10 + .14 * (r() - .5), len = 3.836 + r() * .747;
		const start = polar(.173, a, .017), end = polar(len, a, .017);
		const width = .48 + r() * .213;
		fissures.cut(start, end, 83.37 + r() * .63, 2.14 + r() * 3.16, width, .184);
		for (let j = 0; j < 7; j++) {
			const u = .22 + r() * .67;
			const pos = start.clone().lerp(end, u);
			const sub = pos.clone().add(polar(.3 + r() * 1.21, a + (r() < .5 ? -1 : 1) * (.44 + r() * .76)));
			fissures.cut(pos, sub, 84 + u * 5, 3.47, .091 + r() * .125, .143, .713);
			p.burst(pos, 84 + u * 5, 13, {
				speed: .825,
				rise: 2.89,
				size: .015,
				tint: amber,
				life: .531
			});
		}
	}
	const molten = fissures.create(), blast = flare(fx, cream, .42, 0, false);
	const interior = flare(fx, amber, 0, 0, true);
	p.burst(V(0, 1.21, 0), 84.36, 270, {
		speed: 2.25,
		rise: 5.71,
		power: 2.84,
		life: .954,
		delay: 8,
		g: 13.61
	});
	p.build([
		.068,
		.076,
		.084
	], .163);
	fx.hit(84, "impact", V(), 2.19);
	fx.hit(90, "fracture", V(), 4.1);
	fx.on((f) => {
		hot.u.intensity.value = .184 + kick(f, 9.61) * 1.971 + .25 * bell(f - 44, 11);
		const cooling = kick(f - 84, 27.24), intensity = kick(f - 84, 5.53);
		molten.u.intensity.value = 1.63 * cooling + 1.68 * intensity + .326 * smooth(83, 84, f);
		const pre = windowed(7, 68, 82, 84, f);
		for (let j = 0; j < 8; j++) {
			const a = (j + .5) * tau / 8;
			const pos = polar(R - cooling * .22, a, Math.max(.266, pose(0, f).y - 2.065));
			fx.lamp(4 + j, pos, 1.348 + .75 * cooling, amber, .19 + .137 * pre + .967 * intensity + .776 * cooling);
		}
		blast(V(0, .59, 0), 4.26 * bell(f - 84.38, 1.18) + .41 * intensity, 4.74);
		interior(V(0, 1.38, 0), 1.263 * cooling, 1.849);
	});
}

// source/iii/fx/index.mjs
const builders = [
	crown,
	razor,
	slip,
	split,
	afterbell
];
function createAttack(id, options = {}) {
	const spec = describe(id);
	const fx = kit(spec, options);
	builders[spec.index](fx);
	fx.markers.sort((a, b) => a.time - b.time);
	return fx.seek(0);
}

// source/iii/fx/player.mjs
function positive(number, name) {
	if (!Number.isFinite(number) || number <= 0) throw new RangeError(name + " must be positive");
	return number;
}
function createPlayer(parent, { maxActive = 8, poolLimit = 5, onHit, bank } = {}) {
	if (!parent?.isObject3D) throw new TypeError("The parent must be a Three.js Object3D");
	if (!Number.isSafeInteger(maxActive) || maxActive < 1 || !Number.isSafeInteger(poolLimit) || poolLimit < 0) throw new RangeError("Invalid pool size");
	const grain = makeGrain(), active = /* @__PURE__ */ new Set(), idle = [];
	let disposed = false;
	function check() {
		if (disposed) throw new Error("Player disposed");
	}
	function build(id) {
		return createAttack(id, { grain });
	}
	function release(fx) {
		fx.root.removeFromParent();
		if (disposed || !poolLimit) fx.dispose();
		else {
			if (idle.length >= poolLimit) idle.shift().dispose();
			idle.push(fx);
		}
	}
	function warm(id, count = 1) {
		check();
		const spec = describe(id);
		if (!Number.isSafeInteger(count) || count < 1 || count > poolLimit) throw new RangeError("Warm count must fit the pool");
		const cached = idle.filter((fx) => fx.spec === spec);
		for (const item of cached) idle.splice(idle.indexOf(item), 1);
		idle.push(...cached);
		for (let j = cached.length; j < count; j++) release(build(id));
		return bank?.prepare(spec.id);
	}
	function cast(id, position, { yaw = 0, scale = 1, rate = 1, intensity = 1, onHit: hit = onHit, sound = Boolean(bank), volume = .82, destination } = {}) {
		check();
		const spec = describe(id);
		positive(scale, "Scale");
		positive(rate, "Rate");
		if (!Number.isFinite(yaw) || !Number.isFinite(intensity) || intensity < 0 || !Number.isFinite(volume) || volume < 0) throw new RangeError("Invalid cast parameters");
		if (position && ![
			position.x,
			position.y,
			position.z
		].every(Number.isFinite)) throw new TypeError("Expected a finite position");
		if (sound && !bank?.ready(id)) throw new Error("Await player.warm(id) before casting with sound");
		if (active.size >= maxActive) active.values().next().value.stop();
		const index = idle.findIndex((fx) => fx.spec === spec);
		const fx = index < 0 ? build(id) : idle.splice(index, 1)[0];
		const { root, markers } = fx;
		root.visible = true;
		root.position.set(0, 0, 0);
		if (position) root.position.copy(position);
		root.rotation.set(0, yaw, 0);
		root.scale.setScalar(scale);
		fx.u.uGain.value = intensity;
		parent.add(root);
		fx.seek(0);
		let cursor = 0, voice, elapsed = 0;
		function audio() {
			voice?.stop();
			voice = null;
			if (sound && elapsed < spec.duration) voice = bank.play(id, {
				offset: elapsed,
				rate,
				volume,
				destination
			});
		}
		function stop() {
			if (!active.delete(handle)) return;
			voice?.stop();
			release(fx);
		}
		function seek(t) {
			if (!active.has(handle)) return;
			fx.seek(t);
			elapsed = fx.time;
			cursor = 0;
			while (cursor < markers.length && markers[cursor].time <= elapsed) cursor++;
			audio();
		}
		function advance(dt) {
			if (!active.has(handle)) return;
			fx.update(dt * rate);
			elapsed = fx.time;
			while (cursor < markers.length && markers[cursor].time <= elapsed) {
				const mark = markers[cursor++];
				if (hit) {
					const point = mark.position.clone().applyMatrix4(root.matrixWorld);
					const factor = fx.u.uWorldScale.value;
					const event = {
						id: spec.id,
						kind: mark.kind,
						time: mark.time,
						position: point,
						radius: mark.radius * factor
					};
					if (mark.waveSpeed) event.waveSpeed = mark.waveSpeed * factor;
					hit(event, handle);
					if (!active.has(handle)) return;
				}
			}
			if (elapsed >= spec.duration) stop();
		}
		const handle = {
			root,
			spec,
			stop,
			seek,
			advance,
			get time() {
				return elapsed;
			},
			get active() {
				return active.has(handle);
			}
		};
		active.add(handle);
		try {
			audio();
		} catch (error) {
			stop();
			throw error;
		}
		return handle;
	}
	function update(dt) {
		check();
		if (!Number.isFinite(dt) || dt < 0) throw new RangeError("Delta must be a non-negative number of seconds");
		for (const handle of [...active]) handle.advance(dt);
	}
	function stopAll() {
		for (const handle of active) handle.stop();
	}
	function dispose() {
		if (disposed) return;
		disposed = true;
		stopAll();
		for (const fx of idle) fx.dispose();
		idle.length = 0;
		grain.dispose();
	}
	return {
		warm,
		cast,
		update,
		stopAll,
		dispose,
		get size() {
			return active.size;
		}
	};
}

// source/iii/fx/synth.mjs
function synth(spec, sampleRate = 48e3, seed = 2620921) {
	const rate = sampleRate, N = Math.round(rate * (spec.count / spec.rate + .44)), L = new Float32Array(N), R = new Float32Array(N);
	const TAU = Math.PI * 2, { exp, sin, cos, sqrt, log, max, min, tanh } = Math;
	const rnd = () => (seed = Math.imul(seed, 1664525) + 0x3c6ef35f >>> 0) / 4294967296;
	const bipolar = () => 2 * rnd() - 1, sat = (x) => min(1, max(0, x)), rndpan = () => bipolar() * .91;
	const g = (t, d, a, k) => sat(t / a) * exp(-k * t / d) * sat((d - t) / min(.039, d * .24));
	function voice(at, d, pan, vol, gen) {
		const first = Math.round(at * rate), last = min(Math.round(d * rate), N - first);
		const l = vol * sqrt((1 - pan) * .5), r = vol * sqrt((1 + pan) * .5);
		for (let j = max(-first, 0); j < last; j++) {
			const t = j / rate, s = gen(t, t / d);
			L[first + j] += s * l;
			R[first + j] += s * r;
		}
	}
	function air(at, d, f0, f1, amp, pan = 0, q = 1.1, attack = .012, k = 3, shape = 1) {
		let low = 0, band = 0, repeat = 0, f, div, gain;
		const r = 1 / q, ratio = log(f1 / f0);
		voice(at, d, pan, amp, (t, x) => {
			if (--repeat <= 0) {
				repeat = 32;
				f = Math.tan(Math.PI * min(.4 * rate, f0 * exp(ratio * Math.pow(x, shape))) / rate);
				div = 1 / (1 + f * (f + r));
				gain = sqrt(r / (f + .001));
			}
			const a = (band + f * (bipolar() - low)) * div;
			low = low + a * f + f * a;
			band = 2 * a - band;
			return a * gain * g(t, d, attack, k);
		});
	}
	function tone(at, d, from, to, amp, pan = 0, attack = .006, decay = 3, drop = 0, bend = 0) {
		let phase = 0;
		voice(at, d, pan, amp, (t, x) => {
			const freq = drop ? to + (from - to) * exp(-drop * t) : from * Math.pow(to / from, x);
			phase += TAU * freq / rate;
			return sin(phase + bend * sin(phase * 1.501) * exp(-7 * t)) * g(t, d, attack, decay);
		});
	}
	const kick = (at, s = .8, pitch = 1) => {
		tone(at, 1.68, 164 * pitch, 38 * pitch, s, 0, .004, 4.6, 20, 1.43);
		tone(at + .012, 1.29, 107 * pitch, 73 * pitch, s * .33, -.035, .013, 3.7, 7, .83);
		air(at, .61, 961, 72, s * .64, .04, .91, .002, 4, .4);
		air(at, 1.58, 152, 31, s * .7, 0, .77, .017, 3.6);
		air(at, .14, 3241, 456, s * .32, .14, .87, .002, 6);
	};
	const chime = (at, f, d, amp, pan) => {
		for (const [m, k] of [
			[1, 1],
			[2.713, .31],
			[4.14, .115],
			[5.43, .061]
		]) if (m * f < 13600) tone(at, d / Math.pow(m, .57), f * m * 1.005, f * m, amp * k, pan, .0017, 4.1, 75, .064);
	};
	const rubble = (at, count, depth = 1) => {
		for (let i = 0; i < count; i++) {
			const n = rnd(), t = at + 1.31 * n, r = .38 + .62 * rnd(), pan = rndpan();
			const f = (144 + 620 * rnd()) * depth;
			air(t, .1 + .16 * rnd(), f * 1.41, f * .43, .22 * r * (1 - .68 * n), pan, 1.45, .0011, 6);
			tone(t, .111, f, f * .53, .153 * r * (1 - .51 * n), pan, .001, 5.2, 29, .84);
			air(t + .003, .046, 3124 * r, 1900 * r, .072 * r, pan, 1, 9e-4, 6);
		}
	};
	function pass(at, span, amp, pitch, pan, dir) {
		const d = span * .56;
		for (let i = 0; i < 7; i++) {
			const x = i / 6;
			const s = sin(x * 3.141593);
			const p = max(-.96, min(.96, pan + dir * (x - .5)));
			air(at + span * (x - .58), d, (640 + 1560 * s) * pitch, (121 + 277 * x) * pitch, amp * (.12 + .43 * s), p, .89, .23 * d, 3.7, .54);
			air(at + span * (x - .55), d * .47, (145 + 241 * s) * pitch, 90 * pitch, amp * (.14 + .45 * s), p, 1, .09 * d, 3.1);
		}
		tone(at - span * .43, span * .8, 556 * pitch, 97 * pitch, amp * .3, pan, .34 * span, 1.9, 0, 1.96);
	}
	function ring(at, f, amp, pan, hold = 1.4, ratios = [
		1,
		1.477,
		2.76,
		4.14,
		5.21,
		6.88
	]) {
		for (let i = 0; i < ratios.length; i++) {
			const scale = ratios[i], fq = f * scale;
			if (fq > 14e3) continue;
			tone(at + rnd() * .0016, hold / (.86 + scale * .19), fq * (1.014 + .013 * rnd()), fq, amp / (1 + i * .94), pan, .0015, 3.9, 95, .2);
		}
	}
	function flurry(at, count, d, amp, base, kind) {
		for (let i = 0; i < count; i++) {
			const k = rnd(), t = at + d * k ** 1.4, f = base * (.53 + 1.7 * rnd()), a = amp * (1 - .7 * k) * (.23 + .76 * rnd()), p = rndpan();
			if (kind === 0) {
				air(t, .047, 1.48 * f, .8 * f, a, p, 1.52, 3e-4, 5);
				if (i % 3 === 1) tone(t, .18, 1.33 * f, .63 * f, .48 * a, p, 8e-4, 7, 63, .3);
			} else if (kind === 1) {
				const n = 2 + Math.floor(5 * rnd()), spacing = .002 + rnd() * .01;
				for (let j = 0; j < n; j++) air(t + j * spacing, .02 * j / n + .013, (.4 + 1.1 * rnd()) * f, .54 * f, .61 * a, p, 1.54, 5e-4, 2.9);
				air(t + .005, .055, f * .42, f * .141, .55 * a, p, 1.45, .006, 3.1);
			} else {
				tone(t, .095, f * .86, f * 1.72, .53 * a, p, .001, 5, 28, .13);
				air(t, .063, 1.55 * f, f * .63, a, p, .92, .001, 4);
			}
		}
	}
	const [start, a, b, c, finish] = spec.cadence;
	const hits = spec.accents;
	const control = (x, lo = 0, hi = 1) => min(hi, max(lo, x));
	function string(t, f, amp, p, decay = .979, hold = .62) {
		const size = Math.round(rate / f);
		const line = Float64Array.from({ length: size }, bipolar);
		let j = 0, prev = 0;
		voice(t, hold, p, amp, (s) => {
			const y = line[j];
			line[j] = (prev * .36 + y * .64) * decay;
			j = (j + 1) % size;
			prev = y;
			return g(s, hold, .0015, 1.17) * y;
		});
	}
	function scrape(at, d, f, power, p) {
		air(at, d, f * 2, .63 * f, power, p, 1.21, .008, 2.4);
		air(at + .005, d * .8, 430, 130, power * .65, p, .9, .012, 2);
		for (let i = 0; i < 30; i++) {
			const u = rnd();
			const pitch = f * (.73 + rnd() * .72);
			air(at + u * d, .015 + .036 * rnd(), pitch * 2, .6 * pitch, power * .6 * (1 - u), control(p + .43 * bipolar(), -.9, .9), 2.84, .001, 4);
		}
	}
	function crush(at, amp, pitch = 1, pan = 0) {
		tone(at, .24, 350 * pitch, 63 * pitch, amp * .6, pan, .0018, 4.3, 51, 3.2);
		air(at, .069, 4300 * pitch, 309 * pitch, .71 * amp, pan, 1.23, 8e-4, 5);
		air(at + .004, .29, 320 * pitch, 74 * pitch, .56 * amp, pan, .85, .007, 3.7);
		tone(at + .004, .43, 105 * pitch, 39 * pitch, .42 * amp, pan, .008, 3.8, 17, .92);
	}
	function rush(t, span, pitch, level, dir, rt = .39, ring = .1) {
		const dots = 22;
		for (let i = 0; i < dots; i++) {
			const u = i / 21, v = sin(Math.PI * u) ** 2.9, pt = t + span * (u - .58);
			const pan = dir * (u - .5) * 1.71;
			const a = level * (.02 + .98 * v) / sqrt(dots);
			air(pt, .48 * span, pitch * (2.01 - u * 1.33), pitch * (1.06 - u * .62), a, pan, 1.72, .06 * span, 4.1);
			air(pt, .7 * span, 1.4 * pitch * (.35 + rt * v), .15 * pitch, a * .61, pan, .72, .13 * span, 2.83);
			air(pt, .39 * span, 89 + pitch * .18, 65, a * .94, .55 * pan, 1.4, .045 * span, 2.9);
		}
		let ph = 0;
		voice(t - span * .57, span * 1.15, 0, level * ring, (t, x) => {
			const f = pitch * .3 * (1.02 - .38 * tanh(7 * (x - .47)));
			ph += f * TAU / rate;
			return cos(ph + sin(ph * 1.773) * .6) * sin(Math.PI * x) ** 3;
		});
	}
	if (spec.id === "razor-noon") {
		rush(hits[0], .37, 1670, .64, 1, .5, .15);
		rush(hits[2], .512, 970, .68, -1, .85, .22);
		rush(b - .083, .57, 552, 1, 1, .8, .25);
		rush(c - .065, .756, 2350, .77, -1);
		air(.045, 2.57, 4425, 1227, .105, -.17, .71, .32, .66);
		const skips = hits.slice(0, 8);
		const notes = [
			244,
			818,
			623,
			950,
			361,
			749,
			628,
			453
		];
		for (let i = 0; i < skips.length; i++) {
			const t = skips[i], f = notes[i], p = [
				-.32,
				.5,
				-.41,
				.68,
				-.18,
				.35,
				-.32,
				.1
			][i], hit = i === 4;
			const u = hit ? 1.24 : i === 0 ? .56 : .76;
			pass(t - .032, hit ? .49 : .235, u * .39, hit ? .48 : .8 + .56 * rnd(), p * .45, p < 0 ? -1.44 : 1.44);
			tone(t - .047, .18, f * 2.1, f * .57, .08 * u, p, .035, 1.8, 0, 2.3);
			ring(t, f, .125 * u, p, .76, [
				1,
				2.32,
				3.84,
				4.62,
				7.13
			]);
			scrape(t, .175, f * 2, .225 * u, p);
			crush(t, (hit ? .54 : .17) * u, hit ? .88 : 1.52, p);
			flurry(t, 31, .26, .077, 2647, 2);
		}
		rush(hits[5], .279, 1251, .734, 1, .6, .115);
		kick(c, .448, 1.18);
		flurry(c, 97, .311, .15, 941, 2);
		air(c + .16, finish - c - .143, 92, 2310, .21, .1, 1.31, finish - c - .19, .22);
		const span = hits[9] - hits[8];
		for (let i = 0; i < 14; i++) {
			const x = i / 13, p = -.64 * cos(3.14159 * (x ** 1.67 * 3.73 + .03)), t = finish + span * x ** 1.06;
			crush(t, .09 + .165 * rnd(), 1.74 - .92 * x, p);
			ring(t, 635 - 319 * x, .145, p, .8);
			flurry(t, 14, .28, .09, 3876 - 1410 * x, 0);
		}
		kick(finish, .72, .95);
		rush(finish + .21, .73, 1370, .65, 1);
		rush(finish + span * .66, .64, 968, .56, -1);
		kick(finish + span, .56, 1.09);
		rubble(finish + span * .5, 59, 1.34);
		air(finish, 1.45, 1822, 538, .26, -.36, .74, .09, 2.65);
	} else if (spec.id === "slipstitch") {
		rush(.116, .29, 875, .36, 1, .8, .09);
		rush(a, .366, 2200, .65, -1);
		rush(b - .083, .56, 1147, .76, 1, .76, .17);
		air(b, .83, 3531, 822, .145, -.41, 1.3, .095, .67);
		for (let i = 0; i < 46; i++) {
			const x = i / 45;
			air(b + .45 * x, .034, 3571 + 1859 * rnd(), 1705, .092, 1.2 * x - .6, .82, .002, 3);
		}
		rush(c - .226, .754, 1825, .645, -1, .62, .086);
		const last = finish + .067;
		for (const [i, t] of hits.slice(0, 5).entries()) {
			const p = [
				-.55,
				.54,
				-.62,
				.41,
				.03
			][i], f = [
				274,
				526,
				420,
				748,
				339
			][i];
			pass(t, .235, .37, 1.32, p * .45, -p * 2.1);
			string(t, f, .39, p, .991, .7);
			chime(t + .008, f * 3, .55, .084, p);
			crush(t, .22, i === 4 ? 1.05 : 1.61, p);
		}
		rush(hits[4], .44, 792, .93, 1, .82, .19);
		air(b, .49, 4211, 863, .28, -.07, 1.12, .013, 1.97);
		for (let i = 0; i < 7; i++) {
			const t = hits[5 + i], p = -.32 + i * .125 + (i % 2 ? .072 : -.08);
			const f = [
				277,
				415,
				311,
				467,
				553,
				622,
				831
			][i];
			string(t, f, .37, p, .994, .53);
			ring(t, .74 * f, .083, p, .36, [
				1,
				3.12,
				4.3
			]);
			air(t - .064, .17, 4844, 900, .19, p, .94, .053, 2.07);
			crush(t, .12, 1.9 - .8 * i / 6, p);
			flurry(t, 12, .087, .086, 3800, 1);
		}
		tone(c - .05, finish - c + .07, 103, 222, .095, .05, .128, .77, 0, 1.69);
		air(c + .01, finish - c - .036, 216, 3870, .16, -.03, 1.81, finish - c - .106, .035);
		pass(finish - .026, .23, .72, 1.16, -.09, 1.78);
		kick(finish, .74, 1.04);
		rush(last + .18, .698, 2344, .62, -1, .85, .07);
		for (let i = 0; i < 12; i++) {
			const z = i / 11, t = last + .294 * z ** 1.16, p = .78 - 1.56 * z;
			crush(t, .112, 1.11 + 1.55 * z, p);
			string(t, 781 - 538 * z, .238, p, .971);
			chime(t, 1479 + 640 * rnd(), .72, .076, p);
		}
		flurry(last, 236, 1.03, .147, 2836, 1);
		rubble(last, 42, 1.06);
		pass(last + .3, .48, .26, .69, .15, -1.24);
	} else if (spec.id === "afterbell") {
		function bronze(at, f, power, p) {
			const ratios = [
				.499,
				1,
				1.184,
				1.486,
				2.01,
				2.614,
				2.965,
				3.69,
				4.13,
				4.61,
				5.37,
				6.09,
				6.83,
				8.41,
				11.3,
				14.83
			];
			const strengths = [
				.44,
				.68,
				.34,
				.44,
				.4,
				.34,
				.14,
				.12,
				.088,
				.095,
				.088,
				.065,
				.048,
				.043,
				.029,
				.016
			];
			for (let i = 0; i < ratios.length; i++) {
				const freq = f * ratios[i], hold = 6.15 / (1 + .42 * ratios[i]), v = strengths[i] * power;
				for (const side of [-1, 1]) {
					const hz = freq + side * (.27 + freq * .00172);
					tone(at + .0013 * rnd(), hold, hz * 1.003, hz, v * .454, p + .27 * side, .0023, 4.21, 81, .037);
				}
			}
			crush(at, .54 * power, .88, p);
			for (const [harm, strength] of [
				[3.025, .196],
				[4.054, .19],
				[5.34, .175],
				[6.71, .148],
				[9.14, .087],
				[11.833, .061],
				[17.76, .044]
			]) {
				const fr = f * harm;
				tone(at, 4.53 / (1 + .05 * harm), fr * 1.0016, fr, strength * power, p, .0019, 4.7, 38, .016);
				tone(at + .002, 3.13 / (1 + .06 * harm), fr * .996, fr * .996, strength * .63 * power, -p, .0031, 4.1);
			}
			ring(at, 1002, .115 * power, p, .32, [
				1,
				1.123,
				1.863,
				4.11
			]);
		}
		for (const side of [-1, 1]) {
			air(start, 4.8, 347, 179, .116, side * .72, .73, .31, 1.1);
			tone(.013, a - .01, 50 + side * 1.3, 122, .24, side * .21, .52, .44, 0, .22);
		}
		flurry(.02, 37, .5, .091, 1178, 2);
		pass(a - .132, .72, .45, .34, -.17, 1.15);
		bronze(a, 171, .95, -.21);
		kick(a, .52, .85);
		air(a, .94, 277, 1614, .39, .32, .81, .043, 2.01);
		flurry(a + .1, 162, .79, .12, 1571, 2);
		rush(hits[1], .43, 1250, .47, 1, .51, .11);
		ring(hits[1], 738, .18, .42, .87);
		bronze(b, 153, .79, .29);
		for (let i = 0; i < 10; i++) {
			const u = i / 9, p = .76 - u * 1.5, t = b + u * (hits[4] - b);
			tone(t, .39, 76 + 38 * rnd(), 200 + 150 * rnd(), .047, p, .012, 2.8, 11, .91);
			air(t, .43, 460, 2400, .164, p, .78, .047, 2.29);
			chime(t + .07, 526 * [
				1,
				1.2,
				1.5,
				1.8,
				2
			][i % 5], .64, .074, p);
		}
		for (let i = 0; i < 80; i++) {
			const f = 687 + 2210 * rnd();
			tone(c + rnd() * .587, .12, f * .64, f, .043, rndpan(), .014, 2.81, 13, .035);
		}
		air(finish - .176, .18, 1069, 105, .37, .1, .74, .117, .45);
		for (let i = 0; i < 59; i++) {
			const g = rnd(), t = c + .074 + g * .77, p = rndpan() * .46;
			air(t, .41, 1121 + 501 * rnd(), 233, .101, p, .75, .045, 2.7);
			tone(t, .14, 471 + 210 * rnd(), 1408 + 1201 * rnd(), .039, p, .0021, 5.27);
		}
		bronze(finish, 88, 1.05, .036);
		crush(hits[7], .726, .91, -.08);
		rush(hits[7], .512, 822, .66, 1, .77, .11);
		kick(finish + .02, .85, .88);
		rush(finish + .169, .94, 640, .68, 1);
		for (const s of [-1, 1]) {
			air(finish + .067, 1.86, 1637, 276, .41, s * .7, .77, .119, 1.96);
			air(finish + .09, 1.6, 211, 67, .46, s * .39, .66, .024, 2.6);
		}
		flurry(finish + .036, 298, 1.48, .142, 1149, 2);
		for (let i = 0; i < 31; i++) air(finish + rnd() * .83, .34, 730 * rnd() + 69, 65, .166, rndpan(), 1.08, .022, 3.4);
	} else if (spec.id === "crownfall") {
		function link(t, f, p, power, length = .27) {
			ring(t, f, power * .46, p, length, [
				1,
				1.393,
				2.21,
				2.912,
				4.75,
				6.08,
				8.171
			]);
			ring(t + .004, 1.189 * f, power * .345, p, length * .66, [
				1,
				1.321,
				1.84,
				2.37,
				3.19,
				4.79
			]);
			air(t, .045, 6533, 1105, .44 * power, p, 1.55, 7e-4, 5.8);
			air(t + .002, .13, 1833, 490, .53 * power, p, 2.08, .0014, 5.37);
			tone(t, .14, 452, 158, power * .24, p, .0024, 4.23, 78, 1.26);
		}
		const positions = [
			-.68,
			.66,
			.74,
			-.72
		];
		air(.003, 1.71, 176, 380, .28, .22, .78, .32, .85);
		air(.002, 1.83, 541, 124, .32, -.19, .62, .23, .87);
		for (let h = 0; h < 4; h++) {
			const p = positions[h], offset = h * .055 + .02, length = [
				.72,
				.64,
				1.07,
				1.22
			][h];
			for (let i = 0; i < 18; i++) {
				const x = (i + rnd() * .43) / 18;
				link(offset + length * (1 - (1 - x) ** 1.34), (605 + 373 * rnd()) * (1 - .41 * x), p * (1 - .68 * x), .069 + .092 * x, .195);
			}
			scrape(offset + .04, .36, 602, .102, p);
			air(offset, .67, 5302, 1020, .074, p, .86, .1, .66);
		}
		for (let i = 0; i < 3; i++) {
			const t = hits[i], p = [
				.26,
				-.24,
				0
			][i];
			pass(t - .068, .38, .47, .79, p, -p * 3.13);
			link(t, 232 + 61 * i, p, .59, .75);
			crush(t, .64, .87 + .068 * i, p);
			kick(t, .38 + .107 * i, 1.28 - .146 * i);
			ring(t, 149 + 23 * i, .226, p, 1.13, [
				1,
				1.47,
				2.131,
				2.346,
				3.78,
				4.194,
				5.7,
				8.07
			]);
			flurry(t, 52, .33, .105, 3480, 0);
		}
		const copper = [
			212,
			318,
			425,
			636
		];
		for (let h = 0; h < 4; h++) {
			const t = hits[3 + h], span = [
				15,
				15,
				22,
				22
			][h] / 24, p = positions[h];
			link(t, 876 + 121 * h, p, .164, .48);
			for (let j = 0; j < 36; j++) {
				const u = j / 35, loc = p * (1 - .67 * u), w = sin(3.14159 * u);
				const at = t + span * u;
				air(at, .125, 1281 + 3022 * u, 924 + 792 * u, .013 + .051 * w, loc, 1.22, .014, 2.46);
				if (j % 2 === 0) link(at, (581 + 421 * u + 130 * rnd()) * (1 + .09 * h), loc, .04 + .058 * w, .096);
				if (j % 5 === 0) tone(at, .205, copper[h] * (.9 + u), copper[h] * (1 + u), .022 + .024 * w, loc, .016, 3.88, 0, .4);
			}
			tone(t, span, copper[h] * .47, copper[h], .091, p * .29, span * .83, .19, 0, .56);
			ring(t + span, copper[h], .166, p * .38, .83, [
				1,
				2.01,
				2.987,
				4.06,
				5.117
			]);
			flurry(t + span - .025, 20, .29, .079, 3395, 0);
		}
		const p0 = hits[3];
		tone(p0, c - p0, 39, 75, .219, 0, c - p0 - .25, .2, 0, .81);
		air(p0, c - p0, 129, 491, .35, .02, .82, c - p0 - .17, .28);
		for (let j = 0; j < 6; j++) {
			const at = (52 + 4.6 * j) / 24;
			chime(at, 624 * [
				1,
				1.5,
				1.2,
				2,
				1.5,
				2.4
			][j], .65, .048, (j - 2.5) * .18);
			flurry(at, 26, .38, .066, 2792, 0);
		}
		air(c - .198, .254, 3067, 177, .41, -.046, .81, .115, 1.55);
		link(c, 453, .05, .39, .18);
		pass(finish - .018, .26, .62, .36, .09, .64);
		kick(finish, 1.42, .818);
		crush(finish + .008, 1.27, .786);
		ring(finish + .013, 124, .334, 0, 1.32, [
			1,
			1.115,
			1.876,
			2.63,
			3.55,
			4.19,
			6.8
		]);
		tone(finish + .02, 1.6, 96, 33, .47, .012, .031, 3.4, 9, .56);
		for (let i = 0; i < 4; i++) {
			const at = finish + .03 + i * .039, p = positions[i];
			scrape(at, .36, 451, .38, p);
			crush(at, .32, 1.12 + .132 * i, p);
			air(at, .69, 1209, 106, .19, p, .89, .015, 2.408);
			for (let j = 0; j < 13; j++) {
				const k = rnd();
				link(at + .11 + .88 * k ** 1.57, 295 + 718 * rnd(), p * (.28 + .74 * k), (.184 - .135 * k) * (.4 + .49 * rnd()), .41);
			}
		}
		air(finish + .036, 1.14, 345, 61, .734, 0, .84, .09, 3.07);
		flurry(finish + .035, 274, 1.23, .164, 2221, 0);
		rubble(finish + .11, 135, 1.13);
		rush(finish + .235, .678, 721, .641, 1, .37, .14);
		crush(hits[9], .53, .72, -.22);
		kick(hits[9], .346, 1.12);
		rubble(hits[9], 36, .73);
	} else if (spec.id === "split-second") {
		air(0, .956, 276, 2320, .15, .09, .75, .683, .59);
		tone(0, .923, 212, 419, .101, -.07, .715, .36, 0, .31);
		for (let i = 0; i < 5; i++) {
			const t = hits[i], pan = [
				-.19,
				.31,
				-.42,
				.45,
				-.03
			][i], vol = [
				.43,
				.52,
				.87,
				.79,
				.54
			][i];
			const f = [
				639,
				521,
				687,
				422,
				611
			][i];
			pass(t, .48, vol, .836 + .34 * rnd(), pan * .24, -pan * 3.53);
			rush(t, .586, 1152 + 510 * rnd(), vol, pan < 0 ? 1 : -1, .73, .157);
			tone(t - .128, .363, f * 3.3, f * .55, .144 * vol, pan, .105, 2.222, 0, 1.4);
			tone(t - .025, .221, f * .9, f * .13, .39 * vol, pan, .012, 3.8, 15, 2.3);
			air(t, .22, 6624, 934, .19, pan, .97, .0037, 3.21);
			ring(t + .011, f, .132 * vol, pan, .8, [
				1,
				1.457,
				2.81,
				3.61,
				4.82
			]);
			flurry(t, 37, .435, .083, 3320, 0);
		}
		for (const p of [-.56, .56]) {
			tone(b - .14, .663, 552 + p, 554 + p, .051, p, .32, .35);
			tone(b - .14, .663, 738 + p, 739 + p, .049, -p, .35, .42);
		}
		const shift = hits[5];
		rush(shift, .308, 2779, .612, -1, .44, .16);
		tone(shift, .21, 621, 133, .158, -.13, .006, 4.9, 24, 1.41);
		for (let i = 0; i < 4; i++) {
			const t = hits[i + 6], p = [
				-.33,
				.13,
				.31,
				-.04
			][i], f = [
				212,
				319,
				422,
				161
			][i];
			air(t - .114, .144, 340, 4216, .451, p, .91, .093, .27);
			pass(t - .028, .204, .613, .53 + .083 * i, p * .7, -1.5 * p);
			crush(t, .741, .92 + .131 * i, p);
			ring(t, f, .206, p, 1.1, [
				1,
				1.763,
				2.18,
				3.08,
				4.19,
				7.51
			]);
			air(t, .44, 2330, 173, .39, p, .86, .0011, 3.23);
			flurry(t, 58, .43, .127, 3192, 0);
			kick(t, i === 0 ? .78 : .47, 1.12 - .067 * i);
		}
		kick(finish, .894, .816);
		scrape(finish, .754, 381, .28, -.12);
		rubble(finish + .004, 148, .965);
		air(finish + .014, 1.67, 371, 68, .531, -.061, .88, .052, 2.88);
		tone(finish, .98, 103, 37, .275, 0, .043, 3.71, 8, .35);
		for (let i = 0; i < 3; i++) {
			const t = hits[10 + i], p = [
				-.39,
				.18,
				.36
			][i];
			crush(t, .52 - .064 * i, .79 + .03 * i, p);
			air(t, .88, 278, 78, .27, p, .81, .01, 3.34);
			ring(t, 495 + 147 * i, .124 - .022 * i, p, 1.28, [
				1,
				2.713,
				4.14
			]);
			rubble(t, 32, 1.32);
		}
	} else throw Error("Unknown attack " + spec.id);
	const delay = [
		.0373,
		.04253,
		.04991,
		.05771,
		.0664,
		.0723,
		.0862,
		.0915
	].map((d) => new Float32Array(Math.round(d * rate)));
	const stage = new Float64Array(delay.length);
	let leftDC = 0, rightDC = 0, energy = 0;
	for (let i = 0; i < N; i++) {
		let sum = 0, a = 0, b = 0;
		for (let j = 0; j < 8; j++) {
			const line = delay[j];
			stage[j] += .54 * (line[i % line.length] - stage[j]);
			sum += stage[j];
			a += (j & 1 ? 1 : -1) * stage[j];
			b += (j & 2 ? 1 : -1) * stage[j];
		}
		for (let j = 0; j < 8; j++) {
			const line = delay[j];
			line[i % line.length] = (j & 1 ? L[i] : R[i]) * (j & 4 ? .276 : -.276) + .73 * (stage[j] - sum * .25);
		}
		leftDC += .0029 * (L[i] - leftDC);
		rightDC += .0029 * (R[i] - rightDC);
		const taper = sat((N - i - 1) / (.13 * rate));
		L[i] = tanh((L[i] - leftDC + a * .29) * .94) * taper;
		R[i] = tanh((R[i] - rightDC + b * .29) * .94) * taper;
		energy += L[i] * L[i] + R[i] * R[i];
	}
	const level = min(1.81, .137 / sqrt(energy / (N * 2)));
	for (const ch of [L, R]) for (let i = 0; i < N; i++) ch[i] = .86 * tanh(ch[i] * level * 1.21);
	return [L, R];
}

// source/iii/fx/audio.mjs
const hz = 48e3;
function createWorker() {
	const program = "const generate=" + synth.toString() + `
 onmessage=({data})=>{
   const audio=generate(data,48000)
   postMessage(audio, audio.map(channel=>channel.buffer))
 }`;
	const url = URL.createObjectURL(new Blob([program], { type: "text/javascript" }));
	try {
		return new Worker(url);
	} finally {
		URL.revokeObjectURL(url);
	}
}
function soundBank(context) {
	const sounds = /* @__PURE__ */ new Map(), pending = [], voices = /* @__PURE__ */ new Set();
	let worker, current, closed = false, disabled = false;
	function next() {
		if (closed || current || !pending.length) return;
		current = pending.shift();
		if (!disabled) try {
			if (!worker) {
				worker = createWorker();
				worker.onmessage = ({ data }) => complete(data);
				worker.onerror = (event) => {
					event.preventDefault();
					worker?.terminate();
					worker = null;
					disabled = true;
					fallback();
				};
			}
			worker.postMessage(current.spec);
			return;
		} catch {
			disabled = true;
		}
		fallback();
	}
	function fallback() {
		setTimeout(() => {
			if (closed) return;
			try {
				complete(synth(current.spec, hz));
			} catch (error) {
				fail(error);
			}
		}, 0);
	}
	function fail(error) {
		if (!current) return;
		sounds.delete(current.spec.id);
		current.reject(error);
		current = null;
		next();
	}
	function complete(channels) {
		if (closed || !current) return;
		current.channels = channels;
		current.resolve();
		current = null;
		if (!pending.length) {
			worker?.terminate();
			worker = null;
		}
		next();
	}
	function prepare(id, first = false) {
		if (closed) throw Error("Sound bank disposed");
		const spec = describe(id);
		let item = sounds.get(spec.id);
		if (!item) {
			item = { spec };
			item.promise = new Promise((resolve, reject) => Object.assign(item, {
				resolve,
				reject
			}));
			sounds.set(spec.id, item);
			pending.push(item);
		}
		const i = pending.indexOf(item);
		if (first && i > 0) pending.unshift(...pending.splice(i, 1));
		next();
		return item.promise;
	}
	function play(id, { offset = 0, rate = 1, volume = .82, destination = context.destination, when = context.currentTime } = {}) {
		if (closed) throw Error("Sound bank disposed");
		const spec = describe(id);
		const item = sounds.get(spec.id);
		if (!item?.buffer && !item?.channels) throw Error("Await prepare(id) before playing a sound");
		if (!Number.isFinite(rate) || rate <= 0 || !Number.isFinite(offset) || offset < 0 || offset >= spec.duration) throw RangeError("Invalid sound time or rate");
		if (!item.buffer) {
			const channels = item.channels;
			item.buffer = context.createBuffer(2, channels[0].length, hz);
			channels.forEach((channel, c) => item.buffer.copyToChannel(channel, c));
			item.channels = null;
		}
		const source = context.createBufferSource(), node = context.createGain();
		source.buffer = item.buffer;
		source.playbackRate.value = rate;
		source.connect(node).connect(destination);
		const start = Math.max(context.currentTime, when), duration = (spec.duration - offset) / rate;
		const end = start + duration, level = volume * spec.volume;
		const gain = node.gain;
		gain.setValueAtTime(0, start);
		gain.linearRampToValueAtTime(level, start + Math.min(.006, duration * .25));
		gain.setValueAtTime(level, end - Math.min(.142 / rate, duration * .55));
		gain.linearRampToValueAtTime(0, end);
		let stopping = false;
		const handle = {
			start,
			stop() {
				if (stopping || !voices.has(handle)) return;
				stopping = true;
				const t = context.currentTime;
				if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(t);
				else {
					const v = gain.value;
					gain.cancelScheduledValues(t);
					gain.setValueAtTime(v, t);
				}
				gain.linearRampToValueAtTime(0, t + .014);
				source.stop(t + .015);
			}
		};
		voices.add(handle);
		source.onended = () => {
			source.disconnect();
			node.disconnect();
			voices.delete(handle);
		};
		source.start(start, offset);
		source.stop(end + .003);
		return handle;
	}
	function dispose() {
		if (closed) return;
		closed = true;
		for (const voice of voices) voice.stop();
		worker?.terminate();
		for (const item of sounds.values()) if (!item.channels && !item.buffer) item.reject(/* @__PURE__ */ new Error("Sound bank disposed"));
		sounds.clear();
		pending.length = 0;
		current = null;
	}
	return {
		prepare,
		play,
		dispose,
		ready(id) {
			const item = sounds.get(describe(id).id);
			return Boolean(item?.buffer || item?.channels);
		}
	};
}

export { catalog, createAttack, createPlayer, soundBank, synth };