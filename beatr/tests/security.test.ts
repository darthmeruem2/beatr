import {describe,it,expect} from 'vitest';
import {signTicket,verifyTicket} from '../src/lib/ticket-code';
import {safeNext,safeUrl} from '../src/lib/domain';
import {actionSchema} from '../src/lib/actions';
const value={event:'10000000-0000-4000-8000-000000000001',ticket:'20000000-0000-4000-8000-000000000001',nonce:'30000000-0000-4000-8000-000000000001'};
describe('Application security boundaries',()=>{
 it('accepts valid QR signatures and rejects tampering and another key',()=>{const key='test-secret-that-is-at-least-32-bytes';const code=signTicket(value,key);expect(verifyTicket(code,key)).toEqual(value);expect(()=>verifyTicket(code.replace(value.event,value.ticket),key)).toThrow();expect(()=>verifyTicket(code,'another-secret-that-is-at-least-32-bytes')).toThrow();expect(()=>verifyTicket(code+'.extra',key)).toThrow();});
 it('keeps login redirects on this site',()=>{expect(safeNext('//evil.test')).toBe('/agenda');expect(safeNext('/\\evil.test')).toBe('/agenda');expect(safeNext('/\t/evil.test')).toBe('/agenda');expect(safeNext('/agenda?tab=going')).toBe('/agenda?tab=going');expect(safeNext('https://evil.test')).toBe('/agenda');});
 it('rejects unsafe social URLs and invalid action inputs',()=>{expect(safeUrl.safeParse('javascript:alert(1)').success).toBe(false);expect(safeUrl.safeParse('https://localhost/').success).toBe(false);expect(actionSchema.safeParse({action:'follow',kind:'owner',id:value.event,follow:true}).success).toBe(false);expect(actionSchema.safeParse({action:'review_claim',claim:value.event,approve:true,note:'ok'}).success).toBe(false);});
});
