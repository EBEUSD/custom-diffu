import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { useQuery } from 'react-apollo'
import { useOrderItems } from 'vtex.order-items/OrderItems'
import { usePixel } from 'vtex.pixel-manager'
import { ToastContext } from 'vtex.styleguide'

import QUERY from './queries/productosShorts.graphql'
import styles from './CarruselShorts.css'

interface Short {
  video?: string
  coleccion?: string
  portada?: string
}

interface Props {
  titulo?: string
  subtitulo?: string
  shorts?: Short[]
}

interface Oferta {
  Price: number
  ListPrice: number
  AvailableQuantity: number
}

interface Item {
  itemId: string
  name: string
  measurementUnit: string
  unitMultiplier: number
  images: Array<{ imageUrl: string }>
  sellers: Array<{
    sellerId: string
    sellerName: string
    commertialOffer: Oferta
  }>
}

interface Producto {
  productId: string
  productName: string
  productReference: string
  brand: string
  categories: string[]
  linkText: string
  items: Item[]
}

type Estado = 'listo' | 'agregando' | 'agregado'

const ID_VIDEO = /(?:shorts\/|youtu\.be\/|embed\/|[?&]v=)([\w-]{11})/

const idVideo = (url?: string) => {
  if (!url) return null
  const limpio = url.trim()

  if (/^[\w-]{11}$/.test(limpio)) return limpio

  return ID_VIDEO.exec(limpio)?.[1] ?? null
}

const precio = (valor: number) =>
  `$${Math.round(valor)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`

const resumen = (producto: Producto) => {
  const ofertas = producto.items.reduce<
    Array<{ item: Item; seller: Item['sellers'][number] }>
  >(
    (lista, item) =>
      lista.concat(item.sellers.map(seller => ({ item, seller }))),
    []
  )

  const elegida =
    ofertas.find(
      ({ seller }) => seller.commertialOffer.AvailableQuantity > 0
    ) ?? ofertas[0]

  if (!elegida) return null

  const { item, seller } = elegida
  const oferta = seller.commertialOffer
  const imagen = item.images[0]?.imageUrl

  return {
    productId: producto.productId,
    referencia: producto.productReference,
    marca: producto.brand,
    categoria: producto.categories[0] ?? '',
    nombre: producto.productName,
    url: `/${producto.linkText}/p`,
    imagen: imagen?.replace(/^http:/, 'https:'),
    sku: item.itemId,
    skuNombre: item.name,
    unidad: item.measurementUnit,
    multiplicador: item.unitMultiplier,
    seller: seller.sellerId,
    sellerNombre: seller.sellerName,
    precio: oferta.Price,
    lista: oferta.ListPrice,
    disponible: oferta.AvailableQuantity > 0,
  }
}

type Resumen = NonNullable<ReturnType<typeof resumen>>

const centavos = (valor: number) => Math.round(valor * 100)

function useAgregarAlCarrito(producto: Resumen | null) {
  const { addItems } = useOrderItems()
  const { showToast } = useContext(ToastContext)
  const { push } = usePixel()
  const [estado, setEstado] = useState<Estado>('listo')
  const temporizador = useRef<number>()

  useEffect(() => () => window.clearTimeout(temporizador.current), [])

  const agregar = async () => {
    if (!producto || estado === 'agregando') return

    setEstado('agregando')

    const ok = await addItems([
      {
        id: producto.sku,
        productId: producto.productId,
        quantity: 1,
        seller: producto.seller,
        sellerName: producto.sellerNombre,
        name: producto.nombre,
        skuName: producto.skuNombre,
        price: centavos(producto.precio),
        listPrice: centavos(producto.lista),
        sellingPrice: centavos(producto.precio),
        measurementUnit: producto.unidad,
        unitMultiplier: producto.multiplicador,
        detailUrl: producto.url,
        imageUrls: {
          at1x: producto.imagen ?? '',
          at2x: producto.imagen ?? '',
          at3x: producto.imagen ?? '',
        },
        uniqueId: '',
        options: [],
        assemblyOptions: { added: [], removed: [], parentPrice: 0 },
      },
    ]).catch(() => false)

    if (!ok) {
      setEstado('listo')
      showToast({ message: 'No pudimos agregar el producto. Probá de nuevo.' })

      return
    }

    push({
      event: 'addToCart',
      currency: 'ARS',
      items: [
        {
          skuId: producto.sku,
          variant: producto.skuNombre,
          price: centavos(producto.precio),
          priceIsInt: true,
          name: producto.nombre,
          quantity: 1,
          productId: producto.productId,
          productRefId: producto.referencia,
          brand: producto.marca,
          category: producto.categoria,
          detailUrl: producto.url,
          imageUrl: producto.imagen,
          referenceId: producto.referencia,
          seller: producto.seller,
          sellerName: producto.sellerNombre,
        },
      ],
    })

    showToast({
      message: 'Producto agregado al carrito',
      action: { label: 'Ver carrito', href: '/checkout/#/cart' },
    })

    setEstado('agregado')
    temporizador.current = window.setTimeout(() => setEstado('listo'), 2000)
  }

  return { estado, agregar }
}

function Tarjeta({
  videoId,
  coleccion,
  portada,
  activa,
  onPlay,
}: {
  videoId: string
  coleccion?: string
  portada?: string
  activa: boolean
  onPlay: () => void
}) {
  const { data, loading: cargando } = useQuery<{ products: Producto[] }>(
    QUERY,
    { variables: { coleccion }, skip: !coleccion, ssr: false }
  )

  const encontrado = data?.products?.[0]
  const producto = encontrado ? resumen(encontrado) : null
  const { estado, agregar } = useAgregarAlCarrito(producto)

  const [miniatura, setMiniatura] = useState(
    portada || `https://i.ytimg.com/vi/${videoId}/oardefault.jpg`
  )

  const fallback = () => {
    const alternativa = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`

    if (miniatura !== alternativa) setMiniatura(alternativa)
  }

  return (
    <li className={styles.tarjeta}>
      <div className={styles.video}>
        {activa ? (
          <iframe
            className={styles.iframe}
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1`}
            title={producto?.nombre ?? 'Video'}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            className={styles.play}
            onClick={onPlay}
            aria-label={`Reproducir video${
              producto ? `: ${producto.nombre}` : ''
            }`}
          >
            <img
              className={styles.miniatura}
              src={miniatura}
              onError={fallback}
              alt=""
              loading="lazy"
            />
            <span className={styles.icono} aria-hidden="true">
              <svg viewBox="0 0 64 64" width="64" height="64">
                <circle cx="32" cy="32" r="32" fill="#FF0033" />
                <path fill="#fff" d="M25 19v26l21-13z" />
              </svg>
            </span>
          </button>
        )}
      </div>

      {cargando && <div className={styles.esqueleto} />}

      {!cargando && producto && (
        <div className={styles.pie}>
          <a className={styles.producto} href={producto.url}>
            {producto.imagen && (
              <img
                className={styles.imagenProducto}
                src={producto.imagen}
                alt=""
                loading="lazy"
                width={56}
                height={56}
              />
            )}
            <span className={styles.datos}>
              <span className={styles.nombre}>{producto.nombre}</span>
              {producto.disponible ? (
                <span className={styles.precios}>
                  <span className={styles.precio}>
                    {precio(producto.precio)}
                  </span>
                  {producto.lista > producto.precio && (
                    <s className={styles.lista}>{precio(producto.lista)}</s>
                  )}
                </span>
              ) : (
                <span className={styles.sinStock}>Sin stock</span>
              )}
            </span>
          </a>
          {producto.disponible && (
            <button
              type="button"
              className={styles.agregar}
              onClick={agregar}
              disabled={estado === 'agregando'}
              aria-live="polite"
            >
              {estado === 'agregando' && 'Agregando…'}
              {estado === 'agregado' && 'Agregado ✓'}
              {estado === 'listo' && 'Agregar al carrito'}
            </button>
          )}
        </div>
      )}
    </li>
  )
}

function CarruselShorts({ titulo, subtitulo, shorts = [] }: Props) {
  const pista = useRef<HTMLUListElement>(null)
  const [activa, setActiva] = useState<number | null>(null)
  const [bordes, setBordes] = useState({ inicio: true, fin: true })

  const validos = shorts
    .map(short => ({ ...short, videoId: idVideo(short.video) }))
    .filter((short): short is Short & { videoId: string } => !!short.videoId)

  const medir = useCallback(() => {
    const el = pista.current

    if (!el) return
    setBordes({
      inicio: el.scrollLeft <= 4,
      fin: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    })
  }, [])

  useEffect(() => {
    medir()
    window.addEventListener('resize', medir)

    return () => window.removeEventListener('resize', medir)
  }, [medir, validos.length])

  const mover = (direccion: 1 | -1) => {
    const el = pista.current

    if (!el) return
    el.scrollBy({ left: direccion * el.clientWidth * 0.9, behavior: 'smooth' })
  }

  if (!validos.length) return null

  return (
    <section className={styles.carrusel}>
      {(titulo || subtitulo) && (
        <header className={styles.encabezado}>
          {titulo && <h2 className={styles.titulo}>{titulo}</h2>}
          {subtitulo && <p className={styles.subtitulo}>{subtitulo}</p>}
        </header>
      )}

      <div className={styles.contenedor}>
        <button
          type="button"
          className={`${styles.flecha} ${styles.anterior}`}
          onClick={() => mover(-1)}
          disabled={bordes.inicio}
          aria-label="Anterior"
        >
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path
              d="M15 4l-8 8 8 8"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>
        </button>

        <ul className={styles.pista} ref={pista} onScroll={medir}>
          {validos.map((short, indice) => (
            <Tarjeta
              key={`${short.videoId}-${indice}`}
              videoId={short.videoId}
              coleccion={short.coleccion?.trim()}
              portada={short.portada}
              activa={activa === indice}
              onPlay={() => setActiva(indice)}
            />
          ))}
        </ul>

        <button
          type="button"
          className={`${styles.flecha} ${styles.siguiente}`}
          onClick={() => mover(1)}
          disabled={bordes.fin}
          aria-label="Siguiente"
        >
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path
              d="M9 4l8 8-8 8"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>
        </button>
      </div>
    </section>
  )
}

CarruselShorts.schema = {
  title: 'Carrusel Shorts',
  type: 'object',
  properties: {
    titulo: {
      title: 'Título',
      type: 'string',
      default: 'Vale la pena descubrirlos',
    },
    subtitulo: {
      title: 'Subtítulo',
      type: 'string',
      default: 'Conocé nuestros productos en acción',
    },
    shorts: {
      title: 'Shorts',
      type: 'array',
      minItems: 1,
      items: {
        title: 'Short',
        type: 'object',
        properties: {
          video: {
            title: 'URL del Short de YouTube',
            type: 'string',
          },
          coleccion: {
            title: 'ID de la colección (se muestra su primer producto)',
            type: 'string',
          },
          portada: {
            title: 'Portada (opcional)',
            type: 'string',
            widget: { 'ui:widget': 'image-uploader' },
          },
        },
      },
    },
  },
}

export default CarruselShorts
