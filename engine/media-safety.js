// Conservative local preview limits. These checks are not a sandbox or antivirus.
export const MAX_MEDIA_BYTES = 32 * 1024 * 1024;
export const MAX_IMAGE_PIXELS = 16 * 1024 * 1024;
export function classifyLocalFile(file){
  if (!file || typeof file.name !== 'string' || !Number.isSafeInteger(file.size) || file.size < 0) throw new TypeError('Invalid file');
  const ext = file.name.split('.').pop().toLowerCase();
  const type = typeof file.type === 'string' ? file.type.toLowerCase() : '';
  // SVG and text glTF are not decoded as previews; they retain the generic mascot interaction.
  if (ext === 'svg' || ext === 'gltf' || type === 'image/svg+xml') return 'mascot';
  const kind = ext === 'glb' ? 'glb-file' :
    ['png','jpg','jpeg','webp','gif','avif','bmp'].includes(ext) ? 'image-file' :
    ['mp4','webm','mov','m4v'].includes(ext) ? 'video-file' : 'mascot';
  return file.size > MAX_MEDIA_BYTES ? 'mascot' : kind;
}
export function acceptableDimensions(width,height){
  return Number.isSafeInteger(width) && Number.isSafeInteger(height) && width > 0 && height > 0 &&
    width <= 4096 && height <= 4096 && width*height <= MAX_IMAGE_PIXELS;
}
/** Accept only self-contained GLB 2 containers with embedded buffer/image data. */
export function validateLocalGlb(buffer){
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength < 20 || buffer.byteLength > MAX_MEDIA_BYTES) throw new Error('Invalid GLB size');
  const view = new DataView(buffer);
  if (view.getUint32(0,true)!==0x46546c67 || view.getUint32(4,true)!==2 || view.getUint32(8,true)!==buffer.byteLength) throw new Error('Invalid GLB header');
  const length=view.getUint32(12,true);
  if (!length || length%4 || length>2*1024*1024 || 20+length>buffer.byteLength || view.getUint32(16,true)!==0x4e4f534a) throw new Error('Invalid GLB JSON chunk');
  const json=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(buffer,20,length)));
  if (!json || json.asset?.version!=='2.0') throw new Error('Unsupported GLB asset');
  const pending=[json]; let visited=0;
  while(pending.length){
    const obj=pending.pop();
    if (++visited>100000) throw new Error('GLB structure too complex');
    if (!obj || typeof obj!=='object') continue;
    for (const [key,value] of Object.entries(obj)){
      if (key==='uri') throw new Error('External or URI-based GLB resources are disabled');
      if (value && typeof value==='object') pending.push(value);
    }
  }
  if (json.extensionsRequired?.length) throw new Error('Required GLB extensions are unsupported');
  for(const key of ['nodes','meshes','materials','textures','images','accessors','bufferViews']){
    if(json[key]!==undefined && (!Array.isArray(json[key]) || json[key].length>2048)) throw new Error('GLB resource limit exceeded');
  }
  // Reject malformed or excessively deep node graphs before the loader recurses.
  const nodes = json.nodes || [], parents = new Int32Array(nodes.length).fill(-1);
  for (let i = 0; i < nodes.length; i++){
    const node = nodes[i];
    if (!node || typeof node !== 'object' || Array.isArray(node)) throw new Error('Invalid GLB node');
    if (node.children === undefined) continue;
    if (!Array.isArray(node.children) || node.children.length > nodes.length) throw new Error('Invalid GLB node children');
    for (const child of node.children){
      if (!Number.isInteger(child) || child < 0 || child >= nodes.length || parents[child] !== -1)
        throw new Error('Invalid GLB node hierarchy');
      parents[child] = i;
    }
  }
  const roots = [];
  for (let i = 0; i < nodes.length; i++) if (parents[i] === -1) roots.push([i, 1]);
  let traversed = 0;
  while (roots.length){
    const [index, depth] = roots.pop();
    if (depth > 128) throw new Error('GLB node depth limit exceeded');
    traversed++;
    for (const child of nodes[index].children || []) roots.push([child, depth + 1]);
  }
  if (traversed !== nodes.length) throw new Error('Cyclic GLB node hierarchy');
  let count=0;
  for(const accessor of json.accessors||[]){
    if(!Number.isSafeInteger(accessor.count)||accessor.count<0||accessor.count>1000000)throw new Error('GLB accessor limit exceeded');
    count+=accessor.count;
    if(count>2000000)throw new Error('GLB total accessor limit exceeded');
  }
  // Verify the chunk structure before handing the container to the renderer.
  let offset=20+length,binBytes=0;
  if(offset<buffer.byteLength){
    if(offset+8>buffer.byteLength || view.getUint32(offset+4,true)!==0x004e4942)throw new Error('Unsupported GLB chunk');
    binBytes=view.getUint32(offset,true);
    if(binBytes%4 || offset+8+binBytes!==buffer.byteLength)throw new Error('Invalid GLB binary chunk');
  }
  if(!Array.isArray(json.buffers)||json.buffers.length!==1||!Number.isSafeInteger(json.buffers[0].byteLength)||json.buffers[0].byteLength<0||json.buffers[0].byteLength>binBytes)throw new Error('GLB buffer outside container');
  // A valid container header is insufficient: each view must refer to the
  // declared embedded buffer, not padding or bytes outside that buffer.
  const declaredBytes = json.buffers[0].byteLength;
  for (const bufferView of json.bufferViews || []){
    if (!bufferView || typeof bufferView !== 'object' || bufferView.buffer !== 0)
      throw new Error('Invalid GLB buffer view');
    const offset = bufferView.byteOffset ?? 0, size = bufferView.byteLength;
    if (!Number.isSafeInteger(offset) || offset < 0 ||
        !Number.isSafeInteger(size) || size <= 0 ||
        offset > declaredBytes || size > declaredBytes - offset)
      throw new Error('GLB buffer view outside declared buffer');
  }
  return json;
}
