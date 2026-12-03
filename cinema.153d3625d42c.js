// Separable quarter-resolution bloom keeps the full-resolution pass inexpensive.
// The scene stays in linear space until the final ACES and display transform.
function cinematicOutput(T,renderer){
 const quadScene=new T.Scene(),quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;quadScene.add(quad);
 const vertexShader='varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const make=(uniforms,frag)=>new T.ShaderMaterial({uniforms,vertexShader,depthTest:false,depthWrite:false,fragmentShader:'varying vec2 uv0;'+frag});
 const source={value:null},inv={value:new T.Vector2()},direction={value:new T.Vector2()};
 const extract=make({source,inv},`uniform sampler2D source;uniform vec2 inv;
 void main(){vec3 c=(texture2D(source,uv0+inv).rgb+texture2D(source,uv0-inv).rgb+
 texture2D(source,uv0+vec2(inv.x,-inv.y)).rgb+texture2D(source,uv0+vec2(-inv.x,inv.y)).rgb)*.25;
 float light=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.78,1.65,light),1.);}`);
 const blur=make({source,direction},`uniform sampler2D source;uniform vec2 direction;
 void main(){vec3 c=texture2D(source,uv0).rgb*.227027;
 c+=(texture2D(source,uv0+direction*1.384615).rgb+texture2D(source,uv0-direction*1.384615).rgb)*.316216;
 c+=(texture2D(source,uv0+direction*3.230769).rgb+texture2D(source,uv0-direction*3.230769).rgb)*.070270;
 gl_FragColor=vec4(c,1.);}`);
 const glow={value:null};
 const finish=make({source,glow,inv},`uniform sampler2D source,glow;uniform vec2 inv;
 void main(){vec3 c=texture2D(source,uv0).rgb;
 vec3 neighbors=(texture2D(source,uv0+vec2(inv.x,0.)).rgb+texture2D(source,uv0-vec2(inv.x,0.)).rgb+
 texture2D(source,uv0+vec2(0.,inv.y)).rgb+texture2D(source,uv0-vec2(0.,inv.y)).rgb)*.25;
 c=max(vec3(0.),c+.15*(c-neighbors))+texture2D(glow,uv0).rgb*.16;
 c*=1.-.11*smoothstep(.25,.72,length(uv0-.5));gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`);
 let full,a,b;
 function release(){for(const rt of [full,a,b])rt?.dispose();full=a=b=null}
 function pass(rt,mat){renderer.setRenderTarget(rt);quad.material=mat;renderer.render(quadScene,quadCamera)}
 return {release,draw(scene,camera,width,height){
  const ratio=renderer.getPixelRatio(),w=Math.max(1,Math.floor(width*ratio)),h=Math.max(1,Math.floor(height*ratio));
  if(!full){
   const hdr=renderer.extensions.has('EXT_color_buffer_float')&&renderer.capabilities.isWebGL2;
   const options={type:hdr?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter};
   full=new T.WebGLRenderTarget(w,h,options);
   full.samples=renderer.capabilities.isWebGL2?Math.min(2,renderer.capabilities.maxSamples):0;
   a=new T.WebGLRenderTarget(1,1,{...options,depthBuffer:false});b=a.clone();
  }
  // Keep a shared allocation even when a split screen has an odd pixel width.
  if(Math.abs(full.width-w)>1||full.height!==h)full.setSize(w,h);
  const sw=Math.max(1,full.width>>2),sh=Math.max(1,full.height>>2);a.setSize(sw,sh);b.setSize(sw,sh);
  renderer.setRenderTarget(full);renderer.render(scene,camera);
  inv.value.set(1/full.width,1/full.height);source.value=full.texture;pass(a,extract);
  direction.value.set(1.5/sw,0);source.value=a.texture;pass(b,blur);
  direction.value.set(0,1.5/sh);source.value=b.texture;pass(a,blur);
  source.value=full.texture;glow.value=a.texture;pass(null,finish);
 }};
}
