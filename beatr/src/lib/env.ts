export const hasBackend=()=>Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
export const isDemo=()=>process.env.NEXT_PUBLIC_DEMO_MODE==='true'||(!hasBackend()&&process.env.NODE_ENV==='development');
export function appUrl(){const value=process.env.NEXT_PUBLIC_APP_URL||'http://localhost:3000';return new URL(value).origin;}
export function requiredSecret(name:'SUPABASE_SECRET_KEY'|'STRIPE_SECRET_KEY'|'STRIPE_WEBHOOK_SECRET'|'TICKET_SIGNING_SECRET'|'CRON_SECRET'){
 const value=process.env[name];if(!value)throw new Error(`Missing server configuration: ${name}`);return value;
}
