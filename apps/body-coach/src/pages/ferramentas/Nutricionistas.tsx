import Personais from './Personais';

// A mesma busca, só com quem informou CRN. Quem já tem personal continua com ele e ganha o nutricionista.
export default function Nutricionistas() {
  return <Personais nutri />;
}
