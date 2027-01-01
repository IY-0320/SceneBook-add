// 별도 테스트 실리에서만 실행. st-lib가 AI와 그림 서버 응답을 대신합니다.
const { open } = require('./st-lib.cjs');
const assert = require('node:assert/strict');

async function run() {
    const { p, st, close } = await open();
    const evaluate = fn => p.evaluate(fn);
    const check = (name, actual, expected) => {
        try { assert.deepEqual(actual, expected); console.log('OK', name); }
        catch (e) { process.exitCode = 1; console.error('FAIL', name, e.message); }
    };
    try {
        await evaluate(async () => {
            window.ctx = () => SillyTavern.getContext();
            window.draw = cmd => ctx().executeSlashCommandsWithOptions('/scenegen ' + cmd);
            window.view = () => Object.values(ctx().chat[0].extra.autopic2.views)[0];
            await ctx().openCharacterChat('round52-home');
            await put('첫 문단.\n\n둘째 문단.');
        });
        st.slow = 900;
        await evaluate(async () => {
            await draw('rainy street');
            await draw('blue sky');
            await draw('mode=ai');
            await w(4100);
        });
        check('같은 답변의 수동 요청 세 건', st.gens.map(g => g.scene.prompt.match(/rainy street|blue sky|ai room \d+/)?.[0]), ['rainy street','blue sky','ai room 1']);
        check('각각 새 자리로 삽입', await evaluate(() => view().slots.length), 3);
        st.slow = 0;

        await evaluate(async () => {
            await put('갤러리 테스트.', Array.from({length:27}, (_,i) => ({versions:[job(uid(i))]})));
            await ctx().executeSlashCommandsWithOptions('/scenebook');
        });
        const d = p.locator('dialog.ap2-studio');
        await d.locator('.ap2-nav-item[data-page="gallery"]').click();
        const page = d.locator('.ap2-page[data-page="gallery"]');
        const search = page.locator('input[type=search]');
        await search.fill('old scene');
        await page.locator('[aria-label="갤러리 범위"]').selectOption('chat');
        await page.locator('[aria-label="다음 페이지"]').click();
        await page.locator('[aria-label="고르기"]').click();
        await page.locator('.ap2-gallery-item').first().click();
        const snapshot = () => page.evaluate(el => [
            el.querySelector('input').value, el.querySelector('[aria-label="갤러리 범위"]').value,
            el.querySelector('.ap2-gallery-pager').innerText.trim(),
            el.querySelector('.ap2-gallery-item[aria-pressed=true] img')?.src,
        ]);
        const before = await snapshot();
        assert.ok(before[3]);
        await evaluate(async () => { await draw('old scene'); await w(1300); });
        check('새 그림 도착 뒤 검색 · 범위 · 쪽 · 선택한 그림', await snapshot(), before);
        check('새 그림도 표시', await page.locator('.ap2-gallery-item').count(), 4);
        // 만든 시각이 1ms라도 다르면 순서가 바뀌므로, 몇 번째인지 대신 실제로 고른 그림을 지웁니다.
        await p.evaluate(src => {
            const at = view().slots.findIndex(slot => slot.versions?.some(job => src.endsWith(job.url)));
            if (at < 0) throw Error('고른 그림을 채팅에서 못 찾음');
            view().slots.splice(at,1);
            document.dispatchEvent(new Event('scenebook-workflow-status'));
        }, before[3]);
        await p.waitForFunction(() => document.querySelectorAll('dialog.ap2-studio .ap2-gallery-item').length === 3);
        check('사라진 그림만 선택 해제', await snapshot(), [...before.slice(0,3), undefined]);
        check('선택 개수도 갱신', await page.locator('.ap2-gallery-tray-count').innerText(), '그림을 눌러 고르세요');
        await d.evaluate(el => el.close());

        for (const kind of ['return','changed','swipe','replaced','away']) {
            const count = st.gens.length;
            const result = await p.evaluate(async kind => {
                await put('분석할 답변 ' + kind);
                window.aiReply = () => new Promise(resolve => {window.finish = resolve;});
                window.finish = null;
                const pending = draw('mode=ai');
                for(let i=0; !window.finish && i<100; i++) await w(30);
                if(!window.finish) throw Error('분석 요청 없음');
                await ctx().openCharacterChat('round52-other');
                if(kind !== 'away') await ctx().openCharacterChat('round52-home');
                if(kind === 'changed') ctx().chat[0].mes = '수정됨';
                if(kind === 'swipe') ctx().chat[0].swipe_id = 1;
                if(kind === 'replaced') ctx().chat[0].extra.autopic2.id = 'other';
                finish(null);
                await pending;
                await w(650);
                if(kind === 'away') {
                    if(ctx().chat.some(m => Object.values(m.extra?.autopic2?.views??{}).some(v => v.draft?.length))) throw Error('다른 채팅에 초안 저장됨');
                    await ctx().openCharacterChat('round52-home');
                    await w(650);
                    await ctx().reloadCurrentChat();
                    await w(400);
                }
                return [view().draft.length, view().slots.length];
            }, kind);
            check('분석 중 채팅 이동 ' + kind, [...result,st.gens.length-count],
                kind === 'return' ? [1,1,1] : kind === 'away' ? [1,0,0] : [0,0,0]);
        }
    } finally { await close(); }
}
run().catch(e => { console.error(e); process.exit(1); });
