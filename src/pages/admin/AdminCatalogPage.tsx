import React, { useEffect, useState } from 'react';
import {
  apiRequest,
  formatCurrency,
  uploadAdminImage,
} from '../../services/api';
import type { CatalogResponse } from '../../types';
import { IconTrash } from '../../components/Icons';

type CatalogTab = 'sizes' | 'packs' | 'flavors' | 'categories';

export const AdminCatalogPage: React.FC = () => {
  const [tab, setTab] = useState<CatalogTab>('sizes');
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  // Sizes
  const [sizeName, setSizeName] = useState('');
  const [sizeDesc, setSizeDesc] = useState('');
  const [sizeUnitsPerBoard, setSizeUnitsPerBoard] = useState('6');
  const [sizeImageUrl, setSizeImageUrl] = useState('');

  // Packs (cantidades habilitadas por tamaño)
  const [packSizeId, setPackSizeId] = useState('');
  const [packLabel, setPackLabel] = useState('');
  const [packUnits, setPackUnits] = useState('');
  const [packDiscount, setPackDiscount] = useState('0');

  // Categories
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catAllowsSelection, setCatAllowsSelection] = useState(false);

  // Pack prices inline editor state: key `${sizePackId}-${categoryId}` -> string price
  const [priceInputs, setPriceInputs] = useState<Record<string, string>>({});

  // Flavors
  const [flavorName, setFlavorName] = useState('');
  const [flavorDesc, setFlavorDesc] = useState('');
  const [flavorCatId, setFlavorCatId] = useState('');
  const [flavorExtra, setFlavorExtra] = useState('0');
  const [flavorImageUrl, setFlavorImageUrl] = useState('');

  const loadCatalog = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<CatalogResponse>('/admin/catalog', {}, true);
      setCatalog(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar catálogo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  const runAction = async (fn: () => Promise<unknown>) => {
    setError('');
    try {
      await fn();
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    }
  };

  const handleUpload = async (
    key: string,
    file: File | undefined,
    onDone: (url: string) => Promise<void> | void
  ) => {
    if (!file) return;
    setUploadingKey(key);
    setError('');
    try {
      const url = await uploadAdminImage(file);
      await onDone(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al subir la foto.');
    } finally {
      setUploadingKey(null);
    }
  };

  if (loading && !catalog) {
    return <p>Cargando catálogo...</p>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Catálogo del Local</h1>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'sizes' ? 'active' : ''}`}
          onClick={() => setTab('sizes')}
        >
          1. Tamaños
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'packs' ? 'active' : ''}`}
          onClick={() => setTab('packs')}
        >
          2. Cantidades y Precios
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'flavors' ? 'active' : ''}`}
          onClick={() => setTab('flavors')}
        >
          3. Sabores
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'categories' ? 'active' : ''}`}
          onClick={() => setTab('categories')}
        >
          Categorías
        </button>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {/* TAB: SIZES */}
      {tab === 'sizes' && catalog && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="card">
            <div className="card-body">
              <h3 style={{ marginTop: 0, marginBottom: 6 }}>Nuevo tamaño</h3>
              <p className="helper-text" style={{ marginTop: 0, marginBottom: 14 }}>
                Definí el nombre del tamaño (ej. Medianos, Grandes, Copetín) y
                cuántos sándwiches trae cada plancha.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(async () => {
                    await apiRequest(
                      '/admin/sizes',
                      {
                        method: 'POST',
                        body: JSON.stringify({
                          name: sizeName,
                          description: sizeDesc || null,
                          unitsPerBoard: Number(sizeUnitsPerBoard || 1),
                          imageUrl: sizeImageUrl || null,
                        }),
                      },
                      true
                    );
                    setSizeName('');
                    setSizeDesc('');
                    setSizeUnitsPerBoard('6');
                    setSizeImageUrl('');
                  });
                }}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                  gap: 12,
                  alignItems: 'end',
                }}
              >
                <div className="field">
                  <label>Nombre del tamaño</label>
                  <input
                    className="input"
                    required
                    value={sizeName}
                    onChange={(e) => setSizeName(e.target.value)}
                    placeholder="Ej: Medianos, Grandes, Copetín"
                  />
                </div>
                <div className="field">
                  <label>Unidades por plancha</label>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={sizeUnitsPerBoard}
                    onChange={(e) => setSizeUnitsPerBoard(e.target.value)}
                    placeholder="Ej: 8"
                  />
                </div>
                <div className="field">
                  <label>Descripción corta (opcional)</label>
                  <input
                    className="input"
                    value={sizeDesc}
                    onChange={(e) => setSizeDesc(e.target.value)}
                    placeholder="Ej: 6 sándwiches por plancha"
                  />
                </div>
                <div className="field">
                  <label>Foto (opcional)</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {sizeImageUrl && (
                      <img src={sizeImageUrl} alt="Vista previa" className="thumb-sm" />
                    )}
                    <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                      {uploadingKey === 'new-size' ? 'Subiendo...' : 'Subir foto'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                        onChange={(e) =>
                          handleUpload('new-size', e.target.files?.[0], (url) =>
                            setSizeImageUrl(url)
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
                <button type="submit" className="btn btn-primary">
                  Guardar tamaño
                </button>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Foto</th>
                    <th>Tamaño</th>
                    <th>Unidades por plancha</th>
                    <th>Estado</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {catalog.sizes.length === 0 ? (
                    <tr>
                      <td colSpan={5}>Todavía no creaste tamaños.</td>
                    </tr>
                  ) : (
                    catalog.sizes.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {s.imageUrl ? (
                              <img src={s.imageUrl} alt={s.name} className="thumb-sm" />
                            ) : (
                              <span className="helper-text">Sin foto</span>
                            )}
                            <label
                              className="btn btn-secondary btn-sm"
                              style={{ cursor: 'pointer' }}
                            >
                              {uploadingKey === `size-${s.id}` ? '...' : 'Foto'}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                hidden
                                onChange={(e) =>
                                  handleUpload(
                                    `size-${s.id}`,
                                    e.target.files?.[0],
                                    (url) =>
                                      runAction(() =>
                                        apiRequest(
                                          `/admin/sizes/${s.id}`,
                                          {
                                            method: 'PATCH',
                                            body: JSON.stringify({ imageUrl: url }),
                                          },
                                          true
                                        )
                                      )
                                  )
                                }
                              />
                            </label>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{s.name}</div>
                          {s.description && (
                            <div className="helper-text">{s.description}</div>
                          )}
                        </td>
                        <td className="tabular" style={{ fontWeight: 600 }}>
                          {s.unitsPerBoard} sándwiches
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`badge ${
                              s.active ? 'badge-success' : 'badge-neutral'
                            }`}
                            style={{ border: 'none', cursor: 'pointer' }}
                            onClick={() =>
                              runAction(() =>
                                apiRequest(
                                  `/admin/sizes/${s.id}`,
                                  {
                                    method: 'PATCH',
                                    body: JSON.stringify({ active: !s.active }),
                                  },
                                  true
                                )
                              )
                            }
                          >
                            {s.active ? 'Activo' : 'Inactivo'}
                          </button>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            aria-label="Eliminar"
                            onClick={() =>
                              runAction(() =>
                                apiRequest(
                                  `/admin/sizes/${s.id}`,
                                  { method: 'DELETE' },
                                  true
                                )
                              )
                            }
                          >
                            <IconTrash />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: SIZE PACKS (CANTIDADES DE VENTA) */}
      {tab === 'packs' && catalog && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="card">
            <div className="card-body">
              <h3 style={{ marginTop: 0, marginBottom: 6 }}>
                ¿En qué cantidades vendés cada tamaño?
              </h3>
              <p className="helper-text" style={{ marginTop: 0, marginBottom: 14 }}>
                El cliente solo podrá comprar en las cantidades que habilites acá
                (ej: Medianos en 24, 48 y 96; Grandes en 12, 24, 48 y 96).
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(async () => {
                    const units = Number(packUnits);
                    await apiRequest(
                      '/admin/size-packs',
                      {
                        method: 'POST',
                        body: JSON.stringify({
                          sizeId: Number(packSizeId),
                          label: packLabel.trim() || `${units} unidades`,
                          unitsCount: units,
                          discountPercent: Number(packDiscount || 0),
                        }),
                      },
                      true
                    );
                    setPackLabel('');
                    setPackUnits('');
                    setPackDiscount('0');
                  });
                }}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: 12,
                  alignItems: 'end',
                }}
              >
                <div className="field">
                  <label>Tamaño</label>
                  <select
                    className="select"
                    required
                    value={packSizeId}
                    onChange={(e) => setPackSizeId(e.target.value)}
                  >
                    <option value="">Seleccionar...</option>
                    {catalog.sizes.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Cantidad total de sándwiches</label>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    required
                    value={packUnits}
                    onChange={(e) => setPackUnits(e.target.value)}
                    placeholder="Ej: 24"
                  />
                </div>
                <div className="field">
                  <label>Nombre visible (opcional)</label>
                  <input
                    className="input"
                    value={packLabel}
                    onChange={(e) => setPackLabel(e.target.value)}
                    placeholder="Ej: 24 unidades"
                  />
                </div>
                <div className="field">
                  <label>Descuento por cantidad (%)</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={packDiscount}
                    onChange={(e) => setPackDiscount(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  Agregar cantidad
                </button>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <h3 style={{ marginTop: 0, marginBottom: 6 }}>
                Precios de la carta por cantidad
              </h3>
              <p className="helper-text" style={{ marginTop: 0, marginBottom: 14 }}>
                Cargá el precio final exacto de cada presentación y variedad (sin
                hacer cálculos por unidad).
              </p>
              {catalog.sizePacks.length === 0 ? (
                <p className="helper-text">
                  Todavía no habilitaste cantidades de venta.
                </p>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Tamaño</th>
                        <th>Cantidad</th>
                        {catalog.flavorCategories.map((cat) => (
                          <th key={cat.id}>{cat.name}</th>
                        ))}
                        <th>Estado</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {catalog.sizePacks.map((p) => (
                        <tr key={p.id}>
                          <td style={{ fontWeight: 600 }}>{p.size?.name}</td>
                          <td className="tabular">{p.label}</td>
                          {catalog.flavorCategories.map((cat) => {
                            const key = `${p.id}-${cat.id}`;
                            const existing = catalog.packPrices.find(
                              (pp) =>
                                pp.sizePackId === p.id &&
                                pp.categoryId === cat.id
                            );
                            const currentVal =
                              priceInputs[key] !== undefined
                                ? priceInputs[key]
                                : existing
                                  ? String(Number(existing.price))
                                  : '';

                            return (
                              <td key={cat.id}>
                                <div
                                  style={{
                                    display: 'flex',
                                    gap: 6,
                                    alignItems: 'center',
                                  }}
                                >
                                  <input
                                    className="input tabular"
                                    type="number"
                                    min="0"
                                    step="1"
                                    style={{ width: 110, padding: '6px 8px' }}
                                    value={currentVal}
                                    placeholder="$"
                                    onChange={(e) =>
                                      setPriceInputs((prev) => ({
                                        ...prev,
                                        [key]: e.target.value,
                                      }))
                                    }
                                  />
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => {
                                      if (!currentVal) return;
                                      runAction(() =>
                                        apiRequest(
                                          '/admin/pack-prices',
                                          {
                                            method: 'POST',
                                            body: JSON.stringify({
                                              sizePackId: p.id,
                                              categoryId: cat.id,
                                              price: Number(currentVal),
                                            }),
                                          },
                                          true
                                        )
                                      );
                                    }}
                                  >
                                    OK
                                  </button>
                                </div>
                              </td>
                            );
                          })}
                          <td>
                            <button
                              type="button"
                              className={`badge ${
                                p.active ? 'badge-success' : 'badge-neutral'
                              }`}
                              style={{ border: 'none', cursor: 'pointer' }}
                              onClick={() =>
                                runAction(() =>
                                  apiRequest(
                                    `/admin/size-packs/${p.id}`,
                                    {
                                      method: 'PATCH',
                                      body: JSON.stringify({
                                        active: !p.active,
                                      }),
                                    },
                                    true
                                  )
                                )
                              }
                            >
                              {p.active ? 'Activo' : 'Inactivo'}
                            </button>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              aria-label="Eliminar"
                              onClick={() =>
                                runAction(() =>
                                  apiRequest(
                                    `/admin/size-packs/${p.id}`,
                                    { method: 'DELETE' },
                                    true
                                  )
                                )
                              }
                            >
                              <IconTrash />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: FLAVORS */}
      {tab === 'flavors' && catalog && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="card">
            <div className="card-body">
              <h3 style={{ marginTop: 0, marginBottom: 6 }}>Nuevo sabor</h3>
              <p className="helper-text" style={{ marginTop: 0, marginBottom: 14 }}>
                Si el sabor tiene el precio base del tamaño, dejá el adicional
                en 0. Si es especial, escribí cuánto suma por cada plancha.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(async () => {
                    await apiRequest(
                      '/admin/flavors',
                      {
                        method: 'POST',
                        body: JSON.stringify({
                          name: flavorName,
                          description: flavorDesc || null,
                          categoryId: flavorCatId ? Number(flavorCatId) : null,
                          extraPricePerBoard: Number(flavorExtra || 0),
                          imageUrl: flavorImageUrl || null,
                        }),
                      },
                      true
                    );
                    setFlavorName('');
                    setFlavorDesc('');
                    setFlavorExtra('0');
                    setFlavorImageUrl('');
                  });
                }}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: 12,
                  alignItems: 'end',
                }}
              >
                <div className="field">
                  <label>Nombre del sabor</label>
                  <input
                    className="input"
                    required
                    value={flavorName}
                    onChange={(e) => setFlavorName(e.target.value)}
                    placeholder="Ej: Jamón y Queso"
                  />
                </div>
                <div className="field">
                  <label>Categoría (opcional)</label>
                  <select
                    className="select"
                    value={flavorCatId}
                    onChange={(e) => setFlavorCatId(e.target.value)}
                  >
                    <option value="">Sin categoría</option>
                    {catalog.flavorCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Adicional por plancha ($)</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    value={flavorExtra}
                    onChange={(e) => setFlavorExtra(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Descripción (opcional)</label>
                  <input
                    className="input"
                    value={flavorDesc}
                    onChange={(e) => setFlavorDesc(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Foto (opcional)</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {flavorImageUrl && (
                      <img
                        src={flavorImageUrl}
                        alt="Vista previa"
                        className="thumb-sm"
                      />
                    )}
                    <label
                      className="btn btn-secondary btn-sm"
                      style={{ cursor: 'pointer' }}
                    >
                      {uploadingKey === 'new-flavor'
                        ? 'Subiendo...'
                        : 'Subir foto'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                        onChange={(e) =>
                          handleUpload(
                            'new-flavor',
                            e.target.files?.[0],
                            (url) => setFlavorImageUrl(url)
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
                <button type="submit" className="btn btn-primary">
                  Agregar sabor
                </button>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Foto</th>
                    <th>Sabor</th>
                    <th>Categoría</th>
                    <th>Adicional por plancha</th>
                    <th>Estado</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {catalog.flavors.length === 0 ? (
                    <tr>
                      <td colSpan={6}>Todavía no creaste sabores.</td>
                    </tr>
                  ) : (
                    catalog.flavors.map((f) => (
                      <tr key={f.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {f.imageUrl ? (
                              <img src={f.imageUrl} alt={f.name} className="thumb-sm" />
                            ) : (
                              <span className="helper-text">Sin foto</span>
                            )}
                            <label
                              className="btn btn-secondary btn-sm"
                              style={{ cursor: 'pointer' }}
                            >
                              {uploadingKey === `flavor-${f.id}` ? '...' : 'Foto'}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                hidden
                                onChange={(e) =>
                                  handleUpload(
                                    `flavor-${f.id}`,
                                    e.target.files?.[0],
                                    (url) =>
                                      runAction(() =>
                                        apiRequest(
                                          `/admin/flavors/${f.id}`,
                                          {
                                            method: 'PATCH',
                                            body: JSON.stringify({ imageUrl: url }),
                                          },
                                          true
                                        )
                                      )
                                  )
                                }
                              />
                            </label>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{f.name}</div>
                          {f.description && (
                            <div className="helper-text">{f.description}</div>
                          )}
                        </td>
                        <td>{f.category?.name || '—'}</td>
                        <td className="tabular">
                          {formatCurrency(f.extraPricePerBoard)}
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`badge ${
                              f.active ? 'badge-success' : 'badge-neutral'
                            }`}
                            style={{ border: 'none', cursor: 'pointer' }}
                            onClick={() =>
                              runAction(() =>
                                apiRequest(
                                  `/admin/flavors/${f.id}`,
                                  {
                                    method: 'PATCH',
                                    body: JSON.stringify({ active: !f.active }),
                                  },
                                  true
                                )
                              )
                            }
                          >
                            {f.active ? 'Activo' : 'Inactivo'}
                          </button>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            aria-label="Eliminar"
                            onClick={() =>
                              runAction(() =>
                                apiRequest(
                                  `/admin/flavors/${f.id}`,
                                  { method: 'DELETE' },
                                  true
                                )
                              )
                            }
                          >
                            <IconTrash />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: CATEGORIES */}
      {tab === 'categories' && catalog && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="card">
            <div className="card-body">
              <h3 style={{ marginTop: 0 }}>Nueva categoría de sabor</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(async () => {
                    await apiRequest(
                      '/admin/flavor-categories',
                      {
                        method: 'POST',
                        body: JSON.stringify({
                          name: catName,
                          description: catDesc || null,
                          allowsFlavorSelection: catAllowsSelection,
                        }),
                      },
                      true
                    );
                    setCatName('');
                    setCatDesc('');
                    setCatAllowsSelection(false);
                  });
                }}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: 12,
                  alignItems: 'end',
                }}
              >
                <div className="field">
                  <label>Nombre</label>
                  <input
                    className="input"
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Ej: Gustos Surtidos, Gustos Elegidos"
                  />
                </div>
                <div className="field">
                  <label>Descripción (opcional)</label>
                  <input
                    className="input"
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                  />
                </div>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    paddingBottom: 8,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={catAllowsSelection}
                    onChange={(e) => setCatAllowsSelection(e.target.checked)}
                  />
                  El cliente elige planchas en esta variedad
                </label>
                <button type="submit" className="btn btn-primary">
                  Agregar categoría
                </button>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Descripción</th>
                    <th>¿Elige planchas?</th>
                    <th>Estado</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {catalog.flavorCategories.length === 0 ? (
                    <tr>
                      <td colSpan={5}>Todavía no creaste categorías.</td>
                    </tr>
                  ) : (
                    catalog.flavorCategories.map((c) => (
                      <tr key={c.id}>
                        <td style={{ fontWeight: 600 }}>{c.name}</td>
                        <td>{c.description || '—'}</td>
                        <td>
                          <button
                            type="button"
                            className={`badge ${
                              c.allowsFlavorSelection
                                ? 'badge-info'
                                : 'badge-neutral'
                            }`}
                            style={{ border: 'none', cursor: 'pointer' }}
                            onClick={() =>
                              runAction(() =>
                                apiRequest(
                                  `/admin/flavor-categories/${c.id}`,
                                  {
                                    method: 'PATCH',
                                    body: JSON.stringify({
                                      allowsFlavorSelection:
                                        !c.allowsFlavorSelection,
                                    }),
                                  },
                                  true
                                )
                              )
                            }
                          >
                            {c.allowsFlavorSelection ? 'Sí (elige sabores)' : 'No (cerrado)'}
                          </button>
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`badge ${
                              c.active ? 'badge-success' : 'badge-neutral'
                            }`}
                            style={{ border: 'none', cursor: 'pointer' }}
                            onClick={() =>
                              runAction(() =>
                                apiRequest(
                                  `/admin/flavor-categories/${c.id}`,
                                  {
                                    method: 'PATCH',
                                    body: JSON.stringify({ active: !c.active }),
                                  },
                                  true
                                )
                              )
                            }
                          >
                            {c.active ? 'Activo' : 'Inactivo'}
                          </button>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            aria-label="Eliminar"
                            onClick={() =>
                              runAction(() =>
                                apiRequest(
                                  `/admin/flavor-categories/${c.id}`,
                                  { method: 'DELETE' },
                                  true
                                )
                              )
                            }
                          >
                            <IconTrash />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
