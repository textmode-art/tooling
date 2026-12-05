[**textmode-tooling v0.0.0**](../../../README.md)

***

[textmode-tooling](../../../README.md) / [@textmode/docs](../README.md) / DocsChecks

# Interface: DocsChecks

Reflection kinds checked for API links, docstrings, and `@example` tags.

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-apilinks"></a> `apiLinks?` | [`ReflectionKindName`](../type-aliases/ReflectionKindName.md)[] | Reflection kinds that require a hosted API reference link. |
| <a id="property-docstrings"></a> `docstrings?` | [`ReflectionKindName`](../type-aliases/ReflectionKindName.md)[] | Reflection kinds that require a JSDoc docstring. |
| <a id="property-examples"></a> `examples?` | [`ReflectionKindName`](../type-aliases/ReflectionKindName.md)[] | Reflection kinds that require at least one `@example` tag. |
