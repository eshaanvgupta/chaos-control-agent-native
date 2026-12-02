import { guestDestination } from '../../../lib/guest-entry';
import { defineEventHandler,HTTPError } from 'h3';
import { startGuest } from '../../lib/guest';
export default defineEventHandler(async event=>{
  const origin=event.req.headers.get('origin');
  if(!origin||origin!==new URL(event.req.url).origin)throw new HTTPError({status:403,message:'Same-origin guest session required.'});
  await startGuest(event);
  const target=guestDestination(new URL(event.req.url).searchParams);
  return new Response(null,{status:303,headers:{location:target}});
});
