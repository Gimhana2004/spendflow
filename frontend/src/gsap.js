// GSAP setup — import { gsap, useGSAP, ScrollTrigger, SplitText } from './gsap.js' anywhere in the app.
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, Flip);

export { gsap, useGSAP, ScrollTrigger, SplitText, Flip };
