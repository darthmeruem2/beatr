import {NextResponse} from 'next/server';
import {paymentClient,handlePaymentEvent} from '@/server/payments';
import {requiredSecret} from '@/lib/env';
import {readRaw} from '@/server/upload';
export const runtime='nodejs';
export async function POST(request:Request){const signature=request.headers.get('stripe-signature');if(!signature)return NextResponse.json({error:'Missing signature'},{status:400});let event;try{const raw=await readRaw(request,1024*1024);event=paymentClient().webhooks.constructEvent(raw,signature,requiredSecret('STRIPE_WEBHOOK_SECRET'));}catch{return NextResponse.json({error:'Invalid webhook'},{status:400});}try{await handlePaymentEvent(event);return NextResponse.json({received:true});}catch{console.error(JSON.stringify({event:'payment_webhook_failed',provider_event:event.id}));return NextResponse.json({error:'Retry required'},{status:500});}}
