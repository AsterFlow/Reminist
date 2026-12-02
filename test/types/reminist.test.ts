import { describe, test } from 'bun:test'
import { expectTypeOf } from 'expect-type'
import { Reminist } from '../../src'
import type { RouteToAutocomplete, RouteToType, ExtractParams } from '../../src/types/reminist'

describe('Reminist Type Testing', () => {
  test('RouteToAutocomplete should convert patterns to user-friendly placeholders', () => {
    expectTypeOf<RouteToAutocomplete<'/user/:id'>>().toEqualTypeOf<'/user/<id>'>();
    expectTypeOf<RouteToAutocomplete<'/posts/[...slug]'>>().toEqualTypeOf<'/posts/<...slug>'>();
    expectTypeOf<RouteToAutocomplete<'/blog/[[...slug]]'>>().toEqualTypeOf<'/blog/<[[...slug]]>'>();
    expectTypeOf<RouteToAutocomplete<'/public/*'>>().toEqualTypeOf<'/public/<*>'>();
    expectTypeOf<RouteToAutocomplete<'/static'>>().toEqualTypeOf<'/static'>();
  });

  test('ExtractParams should extract parameter names from routes', () => {
    expectTypeOf<ExtractParams<'/user/:id'>>().toEqualTypeOf<{ id: string }>();
    expectTypeOf<ExtractParams<'/posts/[...slug]'>>().toEqualTypeOf<{ slug: string }>();
    expectTypeOf<ExtractParams<'/blog/[[...slug]]'>>().toEqualTypeOf<{ slug: string }>();
    expectTypeOf<ExtractParams<'/public/*'>>().toEqualTypeOf<{ '*': string }>();
    expectTypeOf<ExtractParams<'/static'>>().toEqualTypeOf<Record<string, string>>();
  });

  test('Reminist.find should have precisely typed return store and params', () => {
    const router = new Reminist({ keys: ['get'] })
      .add('get', '/user/:id', { kind: 'user' as const })
      .add('get', '/static', { kind: 'static' });

    const matchUser = router.find('get', '/user/123');
    if (matchUser.node) {
        expectTypeOf(matchUser.node.store.kind).toEqualTypeOf<'user'>();
    }
    expectTypeOf(matchUser.params).toEqualTypeOf<{ id: string }>();

    const matchStatic = router.find('get', '/static');
    if (matchStatic.node) {
        expectTypeOf(matchStatic.node.store.kind).toEqualTypeOf<string>();
    }
    expectTypeOf(matchStatic.params).toEqualTypeOf<Record<string, string>>();
  });

  test('[id] is typed like :id', () => {
    expectTypeOf<ExtractParams<'/users/[id]'>>().toEqualTypeOf<{ id: string }>();
    expectTypeOf<ExtractParams<'/users/[id]/posts/:post'>>().toEqualTypeOf<{ id: string, post: string }>();
    expectTypeOf<RouteToType<'/users/[id]/posts'>>().toEqualTypeOf<`/users/${string}/posts`>();
    expectTypeOf<RouteToAutocomplete<'/users/[id]/posts'>>().toEqualTypeOf<'/users/<id>/posts'>();

    const router = new Reminist({ keys: ['GET'] })
      .add('GET', '/users/[id]', { kind: 'user' as const })
      .add('GET', '/docs/[[...slug]]', { kind: 'docs' as const });

    const user = router.find('GET', '/users/5');
    expectTypeOf(user.params).toEqualTypeOf<{ id: string }>();
    expectTypeOf(user.node!.store.kind).toEqualTypeOf<'user'>();
    expectTypeOf(router.find('GET', '/docs').params).toEqualTypeOf<{ slug: string }>();

    const path: string = '/anything';
    expectTypeOf(router.find('GET', path).params).toEqualTypeOf<Record<string, string>>();
  });

  test('every parameter of a route is typed, and static segments add none', () => {
    expectTypeOf<ExtractParams<'/teams/:team/files/[...path]'>>().toEqualTypeOf<{ team: string, path: string }>();
    expectTypeOf<ExtractParams<'/teams/:team/*'>>().toEqualTypeOf<{ team: string, '*': string }>();
    expectTypeOf<ExtractParams<'/event/:id/comments'>>().toEqualTypeOf<{ id: string }>();
    expectTypeOf<ExtractParams<string>>().toEqualTypeOf<Record<string, string>>();
    expectTypeOf<ExtractParams<never>>().toEqualTypeOf<Record<string, string>>();
  });
});
