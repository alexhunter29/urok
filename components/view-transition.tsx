'use client';

import {AnimatePresence,motion,useReducedMotion} from 'motion/react';
import type {ReactNode} from 'react';

export default function ViewTransition({viewKey,children}:{viewKey:string;children:ReactNode}){
 const reduceMotion=useReducedMotion();
 return <AnimatePresence mode="wait" initial={false}>
  <motion.div
   key={viewKey}
   className="content"
   initial={reduceMotion?false:{opacity:0,y:8}}
   animate={{opacity:1,y:0}}
   exit={reduceMotion?{opacity:1}:{opacity:0,y:-4}}
   transition={reduceMotion?{duration:0}:{duration:.2,ease:[.22,1,.36,1]}}
  >{children}</motion.div>
 </AnimatePresence>
}
