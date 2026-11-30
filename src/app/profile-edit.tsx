import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { LoadingState } from '@/components/ui/LoadingState';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { colors } from '@/constants/colors';
import { surfaces, typography } from '@/constants/theme';
import { useSession } from '@/hooks/useSession';
import {
  brDateToIso,
  formatBirthDate,
  formatCep,
  formatCpf,
  formatNameInput,
  formatPhone,
  formatUfInput,
  isoToBrDate,
  isValidCpf,
  onlyDigits,
} from '@/lib/formatters';
import { BRAZILIAN_STATES, shippingService } from '@/services/shippingService';
import { extractMainAddress, userService } from '@/services/userService';

export default function ProfileEditScreen() {
  const router = useRouter();
  const { isLoggedIn, restored } = useSession();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPass, setChangingPass] = useState(false);

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [cpf, setCpf] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');

  const [cep, setCep] = useState('');
  const [logradouro, setLogradouro] = useState('');
  const [numero, setNumero] = useState('');
  const [complemento, setComplemento] = useState('');
  const [bairro, setBairro] = useState('');
  const [cidade, setCidade] = useState('');
  const [estado, setEstado] = useState('SP');

  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');

  useEffect(() => {
    if (!restored) return;
    if (!isLoggedIn) {
      setLoading(false);
      return;
    }
    userService
      .getProfile()
      .then((profile) => {
        setNome(formatNameInput(profile.nome ?? ''));
        setEmail(profile.email ?? '');
        setTelefone(profile.telefone ? formatPhone(profile.telefone) : '');
        setCpf(profile.cpf ? formatCpf(profile.cpf) : '');
        setDataNascimento(isoToBrDate(profile.data_nascimento));
        const main = extractMainAddress(profile.enderecos);
        if (main) {
          setCep(main.cep ? formatCep(main.cep) : '');
          setLogradouro(main.logradouro ?? '');
          setNumero(main.numero ?? '');
          setComplemento(main.complemento ?? '');
          setBairro(main.bairro ?? '');
          setCidade(main.cidade ?? '');
          setEstado(formatUfInput(main.estado || 'SP'));
        }
      })
      .catch((err: Error) => Alert.alert('Erro', err.message))
      .finally(() => setLoading(false));
  }, [isLoggedIn, restored]);

  const handleCep = async (val: string) => {
    const formatted = formatCep(val);
    setCep(formatted);
    const digits = onlyDigits(formatted);
    if (digits.length === 8) {
      const found = await shippingService.lookupCep(digits);
      if (found) {
        setLogradouro(found.logradouro || logradouro);
        setBairro(found.bairro || bairro);
        setCidade(found.localidade || cidade);
        if (found.uf) setEstado(formatUfInput(found.uf));
      }
    }
  };

  const handleSaveProfile = async () => {
    if (nome.trim().length < 2) {
      Alert.alert('Nome inválido', 'Informe seu nome completo (mínimo de 2 caracteres).');
      return;
    }

    const phoneDigits = onlyDigits(telefone);
    if (phoneDigits.length > 0 && (phoneDigits.length < 10 || phoneDigits.length > 11)) {
      Alert.alert('Telefone inválido', 'Informe um telefone com DDD (10 ou 11 dígitos).');
      return;
    }

    const cpfDigits = onlyDigits(cpf);
    if (cpfDigits.length > 0 && !isValidCpf(cpfDigits)) {
      Alert.alert('CPF inválido', 'Verifique o CPF informado (000.000.000-00).');
      return;
    }

    let birthDateIso: string | undefined;
    if (dataNascimento.trim().length > 0) {
      const converted = brDateToIso(dataNascimento);
      if (!converted) {
        Alert.alert('Data inválida', 'Informe a data de nascimento no formato DD/MM/AAAA.');
        return;
      }
      birthDateIso = converted;
    }

    const uf = formatUfInput(estado);
    if (cidade.trim() && !(BRAZILIAN_STATES as readonly string[]).includes(uf)) {
      Alert.alert('UF inválida', 'Informe uma sigla de estado válida (ex.: SP).');
      return;
    }

    setSaving(true);
    try {
      await userService.updateProfile({
        nome: nome.trim(),
        telefone: phoneDigits,
        ...(cpfDigits ? { cpf: cpfDigits } : {}),
        ...(birthDateIso ? { data_nascimento: birthDateIso } : {}),
        ...(cidade.trim() && uf
          ? {
              enderecos: [
                {
                  cep: onlyDigits(cep),
                  logradouro: logradouro.trim(),
                  numero: numero.trim(),
                  complemento: complemento.trim(),
                  bairro: bairro.trim(),
                  cidade: cidade.trim(),
                  estado: uf,
                },
              ],
            }
          : {}),
      });
      Alert.alert('Sucesso', 'Dados atualizados com sucesso.');
    } catch (err) {
      Alert.alert('Erro ao salvar', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!senhaAtual.trim()) {
      Alert.alert('Senha atual', 'Informe sua senha atual.');
      return;
    }
    if (novaSenha.length < 6) {
      Alert.alert('Senha curta', 'A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    setChangingPass(true);
    try {
      await userService.changePassword(senhaAtual, novaSenha);
      setSenhaAtual('');
      setNovaSenha('');
      Alert.alert('Senha alterada', 'Sua senha foi atualizada com sucesso.');
    } catch (err) {
      Alert.alert('Erro', (err as Error).message);
    } finally {
      setChangingPass(false);
    }
  };

  if (!restored || (isLoggedIn && loading)) {
    return <LoadingState variant="profile-edit" />;
  }

  if (!isLoggedIn) {
    return (
      <Screen safeTop={false} contentContainerStyle={styles.content}>
        <View style={[surfaces.card, styles.card]}>
          <Text style={typography.sectionTitle}>Entre na sua conta para editar o perfil.</Text>
          <Button
            title="Entrar"
            variant="primary"
            size="lg"
            fullWidth
            onPress={() => router.replace('/login')}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen safeTop={false} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={[surfaces.card, styles.card]}>
        <SectionTitle title="Dados Pessoais" />

        <View style={styles.fieldGroup}>
          <Text style={typography.label}>Nome completo</Text>
          <TextInput
            value={nome}
            onChangeText={(v) => setNome(formatNameInput(v))}
            placeholder="Seu nome completo"
            placeholderTextColor={colors.muted}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            maxLength={80}
            style={[surfaces.input, styles.input]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={typography.label}>E-mail (não alterável)</Text>
          <TextInput
            value={email}
            editable={false}
            style={[surfaces.input, styles.input, styles.readonlyInput]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={typography.label}>Telefone / WhatsApp</Text>
          <TextInput
            value={telefone}
            onChangeText={(v) => setTelefone(formatPhone(v))}
            placeholder="(00) 0 0000-0000"
            placeholderTextColor={colors.muted}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            maxLength={16}
            style={[surfaces.input, styles.input]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={typography.label}>CPF</Text>
          <TextInput
            value={cpf}
            onChangeText={(v) => setCpf(formatCpf(v))}
            placeholder="000.000.000-00"
            placeholderTextColor={colors.muted}
            keyboardType="numeric"
            maxLength={14}
            style={[surfaces.input, styles.input]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={typography.label}>Data de Nascimento</Text>
          <TextInput
            value={dataNascimento}
            onChangeText={(v) => setDataNascimento(formatBirthDate(v))}
            placeholder="DD/MM/AAAA"
            placeholderTextColor={colors.muted}
            keyboardType="numeric"
            maxLength={10}
            style={[surfaces.input, styles.input]}
          />
        </View>

        <SectionTitle title="Endereço Principal" style={{ marginTop: 8 }} />

        <View style={styles.fieldGroup}>
          <Text style={typography.label}>CEP</Text>
          <TextInput
            value={cep}
            onChangeText={handleCep}
            placeholder="00000-000"
            placeholderTextColor={colors.muted}
            keyboardType="numeric"
            maxLength={9}
            style={[surfaces.input, styles.input]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={typography.label}>Rua / Avenida</Text>
          <TextInput
            value={logradouro}
            onChangeText={setLogradouro}
            placeholder="Nome da rua"
            placeholderTextColor={colors.muted}
            style={[surfaces.input, styles.input]}
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.fieldGroup, { flex: 1 }]}>
            <Text style={typography.label}>Número</Text>
            <TextInput
              value={numero}
              onChangeText={setNumero}
              placeholder="Ex.: 123"
              placeholderTextColor={colors.muted}
              style={[surfaces.input, styles.input]}
            />
          </View>
          <View style={[styles.fieldGroup, { flex: 1.4 }]}>
            <Text style={typography.label}>Complemento</Text>
            <TextInput
              value={complemento}
              onChangeText={setComplemento}
              placeholder="Apto, bloco..."
              placeholderTextColor={colors.muted}
              style={[surfaces.input, styles.input]}
            />
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={typography.label}>Bairro</Text>
          <TextInput
            value={bairro}
            onChangeText={setBairro}
            placeholder="Seu bairro"
            placeholderTextColor={colors.muted}
            style={[surfaces.input, styles.input]}
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.fieldGroup, { flex: 2 }]}>
            <Text style={typography.label}>Cidade</Text>
            <TextInput
              value={cidade}
              onChangeText={setCidade}
              placeholder="Sua cidade"
              placeholderTextColor={colors.muted}
              style={[surfaces.input, styles.input]}
            />
          </View>
          <View style={[styles.fieldGroup, { flex: 0.7 }]}>
            <Text style={typography.label}>UF</Text>
            <TextInput
              value={estado}
              onChangeText={(v) => setEstado(formatUfInput(v))}
              placeholder="SP"
              placeholderTextColor={colors.muted}
              maxLength={2}
              autoCapitalize="characters"
              style={[surfaces.input, styles.input, { textAlign: 'center' }]}
            />
          </View>
        </View>

        <Button
          title={saving ? 'Salvando...' : 'Salvar alterações'}
          variant="primary"
          size="lg"
          fullWidth
          loading={saving}
          onPress={handleSaveProfile}
          style={styles.btnGap}
        />
      </View>

      <View style={[surfaces.card, styles.card]}>
        <SectionTitle title="Alterar Senha" />
        <View style={styles.fieldGroup}>
          <Text style={typography.label}>Senha atual</Text>
          <TextInput
            value={senhaAtual}
            onChangeText={setSenhaAtual}
            placeholder="Digite sua senha atual"
            placeholderTextColor={colors.muted}
            secureTextEntry
            style={[surfaces.input, styles.input]}
          />
        </View>
        <View style={styles.fieldGroup}>
          <Text style={typography.label}>Nova senha</Text>
          <TextInput
            value={novaSenha}
            onChangeText={setNovaSenha}
            placeholder="Mínimo 6 caracteres"
            placeholderTextColor={colors.muted}
            secureTextEntry
            style={[surfaces.input, styles.input]}
          />
        </View>
        <Button
          title={changingPass ? 'Alterando...' : 'Atualizar senha'}
          variant="brown"
          size="lg"
          fullWidth
          loading={changingPass}
          onPress={handleChangePassword}
          style={styles.btnGap}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, gap: 16 },
  card: { gap: 10 },
  fieldGroup: { gap: 4 },
  row: { flexDirection: 'row', gap: 10 },
  input: { backgroundColor: colors.background },
  readonlyInput: {
    backgroundColor: colors.surfaceMuted,
    color: colors.muted,
  },
  btnGap: { marginTop: 6 },
});
