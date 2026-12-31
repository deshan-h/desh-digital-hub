import { supabase } from '../config/supabase';
import { cachedFetch, invalidateCache, clearAllCache } from '../utils/memoryCache';
import { validateTextLkPhone, getPhoneCompareKey } from './smsService';

// ==========================================
// 1. AUTH SERVICE
// ==========================================
export const authService = {
  async login(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    if (error) {
      if (error.message.toLowerCase().includes('email not confirmed')) {
        throw new Error('Email is not confirmed yet. Please confirm the user in Supabase Dashboard -> Authentication -> Users.');
      }
      throw error;
    }
    return { ...data.user, uid: data.user.id };
  },

  async logout() {
    clearAllCache();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async getSession() {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  },

  onAuthStateChange(callback) {
    // Immediate initial check
    supabase.auth.getSession().then(({ data }) => {
      const u = data?.session?.user ? { ...data.session.user, uid: data.session.user.id } : null;
      callback(u, 'INITIAL_SESSION');
    }).catch(() => callback(null, 'ERROR'));

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const u = session?.user ? { ...session.user, uid: session.user.id } : null;
      callback(u, event);
    });
    return () => subscription.unsubscribe();
  }
};

// ==========================================
// 2. CUSTOMERS SERVICE
// ==========================================
let supportsPhone2Column = true;
const isMissingPhone2ColError = (err) => {
  const msg = String(err?.message || err?.details || '').toLowerCase();
  return (err?.code === '42703' || err?.code === 'PGRST204' || msg.includes('phone_2')) && msg.includes('phone_2');
};

export const customerService = {
  async getCustomers({ limit = 1500, force = false } = {}) {
    return cachedFetch(
      `customers:${limit}`,
      async () => {
        const cols = supportsPhone2Column
          ? 'id, name, phone, phone_2, area, most_visited, created_at'
          : 'id, name, phone, area, most_visited, created_at';
        let { data, error } = await supabase
          .from('customers')
          .select(cols)
          .order('name', { ascending: true })
          .limit(limit);

        if (error && isMissingPhone2ColError(error)) {
          supportsPhone2Column = false;
          const retry = await supabase
            .from('customers')
            .select('id, name, phone, area, most_visited, created_at')
            .order('name', { ascending: true })
            .limit(limit);
          data = retry.data;
          error = retry.error;
        }

        if (error) throw error;
        return (data || []).map(c => ({
          id: c.id,
          name: c.name,
          phone: c.phone || '',
          phone2: c.phone_2 || '',
          area: c.area || '',
          mostVisited: Boolean(c.most_visited),
          timestamp: c.created_at,
          createdAt: c.created_at
        }));
      },
      { ttlMs: 30000, force }
    );
  },

  async _validateCustomerUniqueness({ name, phone, phone2, excludeIds = [] }) {
    const excludeSet = new Set((excludeIds || []).filter(Boolean));
    let formattedPhone = '';
    if (phone !== undefined && String(phone || '').trim()) {
      const check = validateTextLkPhone(phone, { required: false });
      if (!check.valid) {
        throw new Error(check.error || 'Invalid Text.lk phone number format.');
      }
      formattedPhone = check.formatted;
    }

    let formattedPhone2 = '';
    if (phone2 !== undefined && String(phone2 || '').trim()) {
      const check2 = validateTextLkPhone(phone2, { required: false });
      if (!check2.valid) {
        throw new Error(check2.error || 'Invalid Text.lk secondary phone number format.');
      }
      formattedPhone2 = check2.formatted;
    }

    const cleanName = name !== undefined ? String(name || '').trim() : undefined;
    const phoneKey = formattedPhone ? getPhoneCompareKey(formattedPhone) : '';
    const phone2Key = formattedPhone2 ? getPhoneCompareKey(formattedPhone2) : '';

    if (phoneKey && phone2Key && phoneKey === phone2Key) {
      throw new Error('Phone Number 1 and Phone Number 2 cannot be the same.');
    }

    if (cleanName || phoneKey || phone2Key) {
      const selectCols = supportsPhone2Column ? 'id, name, phone, phone_2' : 'id, name, phone';
      let { data: existingRows, error } = await supabase
        .from('customers')
        .select(selectCols)
        .limit(2500);

      if (error && isMissingPhone2ColError(error)) {
        supportsPhone2Column = false;
        const retry = await supabase.from('customers').select('id, name, phone').limit(2500);
        existingRows = retry.data;
        error = retry.error;
      }
      if (error) throw error;

      const nameLower = cleanName ? cleanName.toLowerCase() : '';
      for (const row of existingRows || []) {
        if (excludeSet.has(row.id)) continue;
        if (nameLower && String(row.name || '').trim().toLowerCase() === nameLower) {
          throw new Error(`Customer "${row.name}" already exists.`);
        }
        const rowKeys = [getPhoneCompareKey(row.phone), getPhoneCompareKey(row.phone_2)].filter(Boolean);
        if (phoneKey && rowKeys.includes(phoneKey)) {
          throw new Error(`Phone number ${formattedPhone} is already registered to "${row.name}".`);
        }
        if (phone2Key && rowKeys.includes(phone2Key)) {
          throw new Error(`Phone number 2 (${formattedPhone2}) is already registered to "${row.name}".`);
        }
      }
    }

    return { cleanName, formattedPhone, formattedPhone2 };
  },

  async createCustomer({ name, phone = '', phone2 = '', area = '', mostVisited = false }) {
    const trimmedName = String(name || '').trim();
    if (!trimmedName) {
      throw new Error('Customer name is required.');
    }
    const { cleanName, formattedPhone, formattedPhone2 } = await this._validateCustomerUniqueness({
      name: trimmedName,
      phone,
      phone2
    });

    const insertPayload = {
      name: cleanName,
      phone: formattedPhone,
      area: (area || '').trim(),
      most_visited: Boolean(mostVisited)
    };
    if (supportsPhone2Column) {
      insertPayload.phone_2 = formattedPhone2;
    }

    const selectCols = supportsPhone2Column
      ? 'id, name, phone, phone_2, area, most_visited, created_at'
      : 'id, name, phone, area, most_visited, created_at';

    let { data, error } = await supabase
      .from('customers')
      .insert(insertPayload)
      .select(selectCols)
      .single();

    if (error && isMissingPhone2ColError(error)) {
      supportsPhone2Column = false;
      delete insertPayload.phone_2;
      const retry = await supabase
        .from('customers')
        .insert(insertPayload)
        .select('id, name, phone, area, most_visited, created_at')
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error) throw error;
    invalidateCache('customers:');
    return {
      id: data.id,
      name: data.name,
      phone: data.phone || '',
      phone2: data.phone_2 || '',
      area: data.area || '',
      mostVisited: Boolean(data.most_visited),
      timestamp: data.created_at
    };
  },

  async updateCustomer(id, updates) {
    const { cleanName, formattedPhone, formattedPhone2 } = await this._validateCustomerUniqueness({
      name: updates.name,
      phone: updates.phone,
      phone2: updates.phone2,
      excludeIds: [id]
    });

    const payload = {};
    if (updates.name !== undefined) payload.name = cleanName;
    if (updates.phone !== undefined) payload.phone = formattedPhone;
    if (updates.phone2 !== undefined && supportsPhone2Column) payload.phone_2 = formattedPhone2;
    if (updates.area !== undefined) payload.area = (updates.area || '').trim();
    if (updates.mostVisited !== undefined) payload.most_visited = Boolean(updates.mostVisited);

    let { data, error } = await supabase
      .from('customers')
      .update(payload)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error && isMissingPhone2ColError(error)) {
      supportsPhone2Column = false;
      delete payload.phone_2;
      if (Object.keys(payload).length === 0) return null;
      const retry = await supabase
        .from('customers')
        .update(payload)
        .eq('id', id)
        .select()
        .maybeSingle();
      data = retry.data;
      error = retry.error;
    }

    if (error) throw error;
    invalidateCache('customers:');
    invalidateCache('dues:');
    if (updates.name !== undefined) {
      invalidateCache('sales:');
      invalidateCache('repairs:');
      invalidateCache('pendingOrders:');
    }
    return data;
  },

  async deleteCustomer(id) {
    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id);

    if (error) throw error;
    invalidateCache('customers:');
    return true;
  },

  async findOrCreateCustomerByName(name, phone = '', area = '') {
    const trimmed = (name || '').trim();
    if (!trimmed || trimmed === 'No Name Provided') return null;

    let formattedPhone = '';
    if (String(phone || '').trim()) {
      const check = validateTextLkPhone(phone, { required: false });
      if (!check.valid) {
        throw new Error(check.error || 'Invalid Text.lk phone number format.');
      }
      formattedPhone = check.formatted;
    }

    const { data: existing } = await supabase
      .from('customers')
      .select('id, name, phone, area')
      .ilike('name', trimmed)
      .limit(1)
      .maybeSingle();

    if (existing) {
      if (formattedPhone && !existing.phone) {
        await this._validateCustomerUniqueness({ phone: formattedPhone, excludeIds: [existing.id] });
        await supabase.from('customers').update({ phone: formattedPhone }).eq('id', existing.id);
        invalidateCache('customers:');
      }
      return existing.id;
    }

    if (formattedPhone) {
      await this._validateCustomerUniqueness({ phone: formattedPhone });
    }

    const { data: created, error } = await supabase
      .from('customers')
      .insert({
        name: trimmed,
        phone: formattedPhone,
        area: (area || '').trim(),
        most_visited: false
      })
      .select('id')
      .single();

    if (error) {
      console.error('Error auto-creating customer:', error);
      return null;
    }
    invalidateCache('customers:');
    return created.id;
  },

  async bulkCreateCustomers(contacts = [], { allowDuplicates = false } = {}) {
    if (!Array.isArray(contacts) || contacts.length === 0) return [];

    let seenNames = new Set();
    const seenPhones = new Set();

    if (!allowDuplicates) {
      const selectCols = supportsPhone2Column ? 'id, name, phone, phone_2' : 'id, name, phone';
      let { data: existingRows, error: fetchErr } = await supabase
        .from('customers')
        .select(selectCols)
        .limit(2500);
      if (fetchErr && isMissingPhone2ColError(fetchErr)) {
        supportsPhone2Column = false;
        const retry = await supabase.from('customers').select('id, name, phone').limit(2500);
        existingRows = retry.data;
        fetchErr = retry.error;
      }
      if (fetchErr) throw fetchErr;

      seenNames = new Set(
        (existingRows || []).map((r) => String(r.name || '').trim().toLowerCase()).filter(Boolean)
      );
      (existingRows || []).forEach((r) => {
        const k1 = getPhoneCompareKey(r.phone);
        const k2 = getPhoneCompareKey(r.phone_2);
        if (k1) seenPhones.add(k1);
        if (k2) seenPhones.add(k2);
      });
    }

    const rows = [];
    for (const c of contacts) {
      const cleanName = String(c.name || '').trim();
      if (!cleanName) continue;
      const nameKey = cleanName.toLowerCase();
      if (!allowDuplicates && seenNames.has(nameKey)) continue;

      let formattedPhone = '';
      if (String(c.phone || '').trim()) {
        const phoneCheck = validateTextLkPhone(c.phone);
        if (!phoneCheck.valid) continue;
        formattedPhone = phoneCheck.formatted;
        const pKey = getPhoneCompareKey(formattedPhone);
        if (!allowDuplicates) {
          if (pKey && seenPhones.has(pKey)) continue;
          if (pKey) seenPhones.add(pKey);
        }
      }

      let formattedPhone2 = '';
      if (String(c.phone2 || '').trim()) {
        const phone2Check = validateTextLkPhone(c.phone2);
        if (phone2Check.valid) {
          const p1Key = getPhoneCompareKey(formattedPhone);
          const p2Key = getPhoneCompareKey(phone2Check.formatted);
          if (p2Key && p2Key !== p1Key && (allowDuplicates || !seenPhones.has(p2Key))) {
            formattedPhone2 = phone2Check.formatted;
            if (!allowDuplicates) seenPhones.add(p2Key);
          }
        }
      }

      if (!allowDuplicates) seenNames.add(nameKey);
      const row = {
        name: cleanName,
        phone: formattedPhone,
        area: String(c.area || '').trim(),
        most_visited: Boolean(c.mostVisited)
      };
      if (supportsPhone2Column) row.phone_2 = formattedPhone2;
      rows.push(row);
    }

    if (rows.length === 0) return [];

    const inserted = [];
    const CHUNK_SIZE = 100;
    const retCols = supportsPhone2Column
      ? 'id, name, phone, phone_2, area, most_visited, created_at'
      : 'id, name, phone, area, most_visited, created_at';

    for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
      const chunk = rows.slice(i, i + CHUNK_SIZE);
      let { data, error } = await supabase
        .from('customers')
        .insert(chunk)
        .select(retCols);
      if (error && isMissingPhone2ColError(error)) {
        supportsPhone2Column = false;
        const strippedChunk = chunk.map((r) => {
          const copy = { ...r };
          delete copy.phone_2;
          return copy;
        });
        const retry = await supabase
          .from('customers')
          .insert(strippedChunk)
          .select('id, name, phone, area, most_visited, created_at');
        data = retry.data;
        error = retry.error;
      }
      if (error) throw error;
      if (Array.isArray(data)) {
        inserted.push(...data);
      }
    }

    invalidateCache('customers:');
    return inserted;
  },

  async bulkDeleteCustomers(customerIds = []) {
    const cleanIds = Array.from(new Set((customerIds || []).filter(Boolean)));
    if (cleanIds.length === 0) return true;
    const CHUNK_SIZE = 100;
    for (let i = 0; i < cleanIds.length; i += CHUNK_SIZE) {
      const chunk = cleanIds.slice(i, i + CHUNK_SIZE);
      const { error } = await supabase.from('customers').delete().in('id', chunk);
      if (error) throw error;
    }
    invalidateCache('customers:');
    invalidateCache('dues:');
    return true;
  },

  async _reassignCustomerRecordsAndDeleteDuplicates({
    survivingId,
    dupIds = [],
    dueRecordIds = []
  }) {
    const cleanDupIds = Array.from(
      new Set((dupIds || []).filter((id) => id && id !== survivingId))
    );

    if (cleanDupIds.length > 0) {
      const { error: duesMoveErr } = await supabase
        .from('customer_dues')
        .update({ customer_id: survivingId })
        .in('customer_id', cleanDupIds);
      if (duesMoveErr) throw duesMoveErr;

      const { error: salesMoveErr } = await supabase
        .from('daily_sales')
        .update({ customer_id: survivingId })
        .in('customer_id', cleanDupIds);
      if (salesMoveErr) throw salesMoveErr;

      const { error: pendingMoveErr } = await supabase
        .from('pending_orders')
        .update({ customer_id: survivingId })
        .in('customer_id', cleanDupIds);
      if (pendingMoveErr) throw pendingMoveErr;

      const { error: repairsMoveErr } = await supabase
        .from('repairs')
        .update({ customer_id: survivingId })
        .in('customer_id', cleanDupIds);
      if (repairsMoveErr) throw repairsMoveErr;
    }

    const cleanDueIds = Array.from(new Set((dueRecordIds || []).filter(Boolean)));
    if (cleanDueIds.length > 0) {
      const { error: orphanErr } = await supabase
        .from('customer_dues')
        .update({ customer_id: survivingId })
        .in('id', cleanDueIds);
      if (orphanErr) throw orphanErr;
    }

    if (cleanDupIds.length > 0) {
      const { error: delErr } = await supabase.from('customers').delete().in('id', cleanDupIds);
      if (delErr) throw delErr;
    }

    return cleanDupIds.length;
  },

  async mergeCustomers({
    primaryDirectoryId = null,
    targetName,
    targetPhone = '',
    targetPhone2 = '',
    targetArea = '',
    targetMostVisited = false,
    duplicateDirectoryIds = [],
    dueRecordIds = []
  }) {
    const { cleanName, formattedPhone, formattedPhone2 } = await this._validateCustomerUniqueness({
      name: targetName,
      phone: targetPhone,
      phone2: targetPhone2,
      excludeIds: [primaryDirectoryId, ...(duplicateDirectoryIds || [])]
    });

    const mergePayload = {
      name: cleanName,
      phone: formattedPhone,
      area: String(targetArea || '').trim(),
      most_visited: Boolean(targetMostVisited)
    };
    if (supportsPhone2Column) mergePayload.phone_2 = formattedPhone2;

    let survivingId = primaryDirectoryId;
    if (survivingId) {
      let { error: updateErr } = await supabase
        .from('customers')
        .update(mergePayload)
        .eq('id', survivingId);
      if (updateErr && isMissingPhone2ColError(updateErr)) {
        supportsPhone2Column = false;
        delete mergePayload.phone_2;
        const retry = await supabase.from('customers').update(mergePayload).eq('id', survivingId);
        updateErr = retry.error;
      }
      if (updateErr) throw updateErr;
    } else {
      let { data: created, error: createErr } = await supabase
        .from('customers')
        .insert(mergePayload)
        .select('id')
        .single();
      if (createErr && isMissingPhone2ColError(createErr)) {
        supportsPhone2Column = false;
        delete mergePayload.phone_2;
        const retry = await supabase.from('customers').insert(mergePayload).select('id').single();
        created = retry.data;
        createErr = retry.error;
      }
      if (createErr) throw createErr;
      survivingId = created.id;
    }

    await this._reassignCustomerRecordsAndDeleteDuplicates({
      survivingId,
      dupIds: duplicateDirectoryIds,
      dueRecordIds
    });

    invalidateCache('customers:');
    invalidateCache('dues:');
    invalidateCache('sales:');
    invalidateCache('repairs:');
    invalidateCache('pendingOrders:');
    return survivingId;
  },

  /**
   * Auto-merge same-name duplicate clusters: keeps the oldest profile and all its records intact,
   * only appending missing phone / phone_2 numbers from newer duplicate entries.
   */
  async autoMergeSameNameClusters(clusters = []) {
    if (!Array.isArray(clusters) || clusters.length === 0) {
      return { mergedGroups: 0, mergedDuplicates: 0 };
    }

    let mergedGroups = 0;
    let mergedDuplicates = 0;

    for (const cluster of clusters) {
      const survivingId = cluster.primaryDirectoryId;
      if (!survivingId) continue;

      if (cluster.phoneChanged || cluster.nameChanged) {
        const updatePayload = {};
        if (cluster.nameChanged && cluster.nextName && String(cluster.nextName).trim()) {
          updatePayload.name = String(cluster.nextName).trim();
        }
        if (cluster.phoneChanged) {
          if (cluster.nextPhone !== undefined) updatePayload.phone = cluster.nextPhone;
          if (supportsPhone2Column && cluster.nextPhone2 !== undefined) {
            updatePayload.phone_2 = cluster.nextPhone2;
          }
        }
        if (Object.keys(updatePayload).length > 0) {
          let { error: updateErr } = await supabase
            .from('customers')
            .update(updatePayload)
            .eq('id', survivingId);
          if (updateErr && isMissingPhone2ColError(updateErr)) {
            supportsPhone2Column = false;
            delete updatePayload.phone_2;
            const retry = await supabase
              .from('customers')
              .update(updatePayload)
              .eq('id', survivingId);
            updateErr = retry.error;
          }
          if (updateErr) throw updateErr;
        }
      }

      const deletedCount = await this._reassignCustomerRecordsAndDeleteDuplicates({
        survivingId,
        dupIds: cluster.duplicateDirectoryIds,
        dueRecordIds: cluster.dueRecordIds
      });

      mergedGroups += 1;
      mergedDuplicates += deletedCount;
    }

    invalidateCache('customers:');
    invalidateCache('dues:');
    invalidateCache('sales:');
    invalidateCache('repairs:');
    invalidateCache('pendingOrders:');
    return { mergedGroups, mergedDuplicates };
  }
};

// ==========================================
// 3. SALES SERVICE
// ==========================================
function mapSaleRow(s) {
  const cartItems = s.cart_items || s.cartItems || [];
  const desc = s.description || '';
  const isRepair = desc.toLowerCase().startsWith('repair payment:') || cartItems.some(i => i?.isRepairItem);
  const repairCost = isRepair
    ? cartItems.reduce((sum, item) => sum + Number(item?.cost || 0) * Number(item?.qty || 1), 0)
    : 0;
  return {
    id: s.id,
    amount: Number(s.amount),
    discount: Number(s.discount || 0),
    description: desc,
    cartItems,
    isRepair,
    cost: repairCost,
    isCredit: Boolean(s.is_credit ?? s.isCredit),
    isAccountSettlement: Boolean(s.is_account_settlement ?? s.isAccountSettlement),
    userId: s.user_id ?? s.userId,
    customerId: s.customer_id ?? s.customerId,
    customerName: s.customer_name || s.customerName || 'No Name Provided',
    customerPhone: s.customer_phone || s.customerPhone || '',
    customerArea: s.customer_area || s.customerArea || '',
    timestamp: s.created_at || s.timestamp,
    createdAt: s.created_at || s.createdAt
  };
}

export const salesService = {
  async getSales({ sinceDays = 365, limit = 1500, force = false } = {}) {
    return cachedFetch(
      `sales:${sinceDays ?? 'all'}:${limit}`,
      async () => {
        let query = supabase
          .from('view_daily_sales')
          .select('id, amount, discount, description, cart_items, is_credit, is_account_settlement, user_id, created_at, customer_id, customer_name, customer_phone, customer_area')
          .order('created_at', { ascending: false })
          .limit(limit);

        if (sinceDays && Number(sinceDays) > 0) {
          const cutoff = new Date(Date.now() - Number(sinceDays) * 24 * 60 * 60 * 1000).toISOString();
          query = query.gte('created_at', cutoff);
        }

        const { data, error } = await query;
        if (error) throw error;
        return (data || []).map(mapSaleRow);
      },
      { ttlMs: 15000, force }
    );
  },

  /**
   * Single-transaction POS checkout via Postgres RPC (customer upsert + sale + customer dues).
   * Falls back cleanly to sequential inserts if RPC hasn't been deployed yet.
   */
  async completePosCheckout({
    customerName = 'No Name Provided',
    customerPhone = '',
    saleAmount = 0,
    discount = 0,
    description = '',
    cartItems = [],
    isCredit = false,
    isAccountSettlement = false,
    userId = 'system',
    pendingDueAmount = 0,
    pendingDueDescription = '',
    paymentDueAmount = 0,
    paymentDueDescription = 'Payment Received'
  }) {
    const cleanName = (customerName || '').trim() || 'No Name Provided';
    const cleanPhone = (customerPhone || '').trim();

    try {
      const { data, error } = await supabase.rpc('complete_pos_sale', {
        p_customer_name: cleanName,
        p_customer_phone: cleanPhone,
        p_sale_amount: Number(saleAmount || 0),
        p_discount: Number(discount || 0),
        p_description: description || '',
        p_cart_items: cartItems || [],
        p_is_credit: Boolean(isCredit),
        p_is_account_settlement: Boolean(isAccountSettlement),
        p_user_id: userId || 'system',
        p_pending_due_amount: Number(pendingDueAmount || 0),
        p_pending_due_description: pendingDueDescription || description || '',
        p_payment_due_amount: Number(paymentDueAmount || 0),
        p_payment_due_description: paymentDueDescription || 'Payment Received'
      });

      if (!error && data) {
        invalidateCache('sales:');
        invalidateCache('customers:');
        if (Number(pendingDueAmount || 0) > 0 || Number(paymentDueAmount || 0) > 0) {
          invalidateCache('dues:');
        }
        return {
          customerId: data.customerId || null,
          sale: data.sale ? mapSaleRow(data.sale) : null
        };
      }

      if (error && !String(error.message || '').toLowerCase().includes('complete_pos_sale')) {
        throw error;
      }
    } catch (rpcErr) {
      if (!String(rpcErr?.message || '').toLowerCase().includes('complete_pos_sale')) {
        throw rpcErr;
      }
    }

    let createdSale = null;
    if (Number(saleAmount || 0) > 0) {
      createdSale = await this.createSale({
        amount: saleAmount,
        discount,
        description,
        cartItems,
        customerName: cleanName,
        customerPhone: cleanPhone,
        isCredit,
        isAccountSettlement,
        userId
      });
    }

    if (Number(pendingDueAmount || 0) > 0) {
      await duesService.createDue({
        customerName: cleanName,
        phone: cleanPhone,
        area: '',
        amount: pendingDueAmount,
        status: 'Pending',
        description: pendingDueDescription || description,
        linkedSaleId: createdSale?.id || null
      });
    }

    if (Number(paymentDueAmount || 0) > 0) {
      await duesService.createDue({
        customerName: cleanName,
        phone: cleanPhone,
        area: '',
        amount: paymentDueAmount,
        status: 'Paid',
        type: 'Payment',
        description: paymentDueDescription || 'Payment Received',
        linkedSaleId: createdSale?.id || null
      });
    }

    return {
      customerId: createdSale?.customer_id || createdSale?.customerId || null,
      sale: createdSale
    };
  },

  async createSale({
    amount,
    discount = 0,
    description = '',
    cartItems = [],
    customerName = '',
    customerPhone = '',
    isCredit = false,
    isAccountSettlement = false,
    userId = 'system'
  }) {
    let customerId = null;
    if (customerName && customerName.trim() && customerName.trim() !== 'No Name Provided') {
      customerId = await customerService.findOrCreateCustomerByName(customerName, customerPhone);
    }

    const { data, error } = await supabase
      .from('daily_sales')
      .insert({
        customer_id: customerId,
        amount: Number(amount),
        discount: Number(discount || 0),
        description,
        cart_items: cartItems,
        is_credit: Boolean(isCredit),
        is_account_settlement: Boolean(isAccountSettlement),
        user_id: userId
      })
      .select()
      .single();

    if (error) throw error;
    invalidateCache('sales:');
    return {
      id: data.id,
      ...data,
      customerName: customerName || 'No Name Provided',
      cartItems: data.cart_items,
      isCredit: data.is_credit,
      timestamp: data.created_at
    };
  },

  async deleteSale(id) {
    const { error } = await supabase
      .from('daily_sales')
      .delete()
      .eq('id', id);

    if (error) throw error;
    invalidateCache('sales:');
    return true;
  },

  async updateSale(id, updates) {
    const payload = {};
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.cartItems !== undefined) payload.cart_items = updates.cartItems;
    if (updates.amount !== undefined) payload.amount = Number(updates.amount);
    if (updates.discount !== undefined) payload.discount = Number(updates.discount);
    if (updates.isCredit !== undefined) payload.is_credit = Boolean(updates.isCredit);

    const { data, error } = await supabase
      .from('daily_sales')
      .update(payload)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) throw error;
    invalidateCache('sales:');
    return data;
  }
};

// ==========================================
// 4. CUSTOMER DUES SERVICE
// ==========================================
export const duesService = {
  async getCustomerDues({ limit = 1000, force = false } = {}) {
    return cachedFetch(
      `dues:${limit}`,
      async () => {
        const { data, error } = await supabase
          .from('view_customer_dues')
          .select('id, amount, status, type, description, is_pos_arrears, linked_sale_id, created_at, customer_id, customer_name, customer_phone, customer_area')
          .order('created_at', { ascending: false })
          .limit(limit);

        if (error) throw error;
        return (data || []).map(d => ({
          id: d.id,
          customerId: d.customer_id,
          name: d.customer_name || 'Unknown',
          phone: d.customer_phone || '',
          area: d.customer_area || '',
          amount: Number(d.amount),
          status: d.status || 'Pending',
          type: d.type || null,
          description: d.description || '',
          isPosArrears: Boolean(d.is_pos_arrears),
          linkedSaleId: d.linked_sale_id,
          timestamp: d.created_at,
          createdAt: d.created_at
        }));
      },
      { ttlMs: 20000, force }
    );
  },

  async createDue({
    customerId = null,
    customerName,
    phone = '',
    area = '',
    amount,
    status = 'Pending',
    type = null,
    description = '',
    isPosArrears = true,
    linkedSaleId = null
  }) {
    let finalCustId = customerId;
    if (!finalCustId && customerName) {
      finalCustId = await customerService.findOrCreateCustomerByName(customerName, phone, area);
    }

    const { data, error } = await supabase
      .from('customer_dues')
      .insert({
        customer_id: finalCustId,
        amount: Number(amount),
        status,
        type,
        description,
        is_pos_arrears: Boolean(isPosArrears),
        linked_sale_id: linkedSaleId || null
      })
      .select()
      .single();

    if (error) throw error;
    invalidateCache('dues:');
    return {
      id: data.id,
      name: customerName,
      phone,
      area,
      ...data,
      timestamp: data.created_at
    };
  },

  async updateDue(id, updates) {
    const payload = {};
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.amount !== undefined) payload.amount = Number(updates.amount);
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.linkedSaleId !== undefined) payload.linked_sale_id = updates.linkedSaleId;

    const { data, error } = await supabase
      .from('customer_dues')
      .update(payload)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) throw error;
    invalidateCache('dues:');
    return data;
  },

  async deleteDue(id) {
    const { error } = await supabase
      .from('customer_dues')
      .delete()
      .eq('id', id);

    if (error) throw error;
    invalidateCache('dues:');
    return true;
  }
};

// ==========================================
// 5. POS CATEGORIES & ITEMS SERVICE
// ==========================================
export const categoryService = {
  async getCategories({ force = false } = {}) {
    return cachedFetch(
      'categories:all',
      async () => {
        const { data, error } = await supabase
          .from('pos_categories')
          .select('*');

        if (error) throw error;
        return (data || []).map(cat => ({
          id: cat.id,
          category: cat.category,
          icon: cat.icon || 'Package',
          items: cat.items || [],
          order: cat.order ?? 999,
          timestamp: cat.created_at
        }));
      },
      { ttlMs: 30000, force }
    );
  },

  async createCategory({ category, icon = 'Package', items = [], order = 999 }) {
    let { data, error } = await supabase
      .from('pos_categories')
      .insert({ category, icon, items, order })
      .select()
      .single();

    if (error && (error.code === 'PGRST204' || String(error.message || '').includes("'order'"))) {
      ({ data, error } = await supabase
        .from('pos_categories')
        .insert({ category, icon, items })
        .select()
        .single());
    }

    if (error) throw error;
    invalidateCache('categories:');
    return data;
  },

  async updateCategory(id, updates) {
    let { data, error } = await supabase
      .from('pos_categories')
      .update(updates)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error && updates && 'order' in updates && (error.code === 'PGRST204' || String(error.message || '').includes("'order'"))) {
      const rest = { ...updates };
      delete rest.order;
      if (Object.keys(rest).length === 0) {
        invalidateCache('categories:');
        return { id, ...updates };
      }
      ({ data, error } = await supabase
        .from('pos_categories')
        .update(rest)
        .eq('id', id)
        .select()
        .maybeSingle());
    }

    if (error) throw error;
    invalidateCache('categories:');
    return data;
  },

  async deleteCategory(id) {
    const { error } = await supabase
      .from('pos_categories')
      .delete()
      .eq('id', id);

    if (error) throw error;
    invalidateCache('categories:');
    return true;
  },

  subscribe(callback) {
    const channelName = `pos_categories_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pos_categories' }, () => {
        categoryService.getCategories({ force: true }).then(callback).catch(console.error);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
};

// ==========================================
// 6. REPAIRS SERVICE
// ==========================================
export const repairService = {
  async getRepairs() {
    const { data, error } = await supabase
      .from('view_repairs')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map(r => ({
      id: r.id,
      customerId: r.customer_id,
      customerName: r.customer_name || 'Unknown',
      phone: r.customer_phone || '',
      deviceModel: r.device_model,
      issue: r.issue,
      cost: Number(r.cost || 0),
      estimatedCost: Number(r.estimated_cost || 0),
      status: r.status || 'Pending',
      isPaid: Boolean(r.is_paid),
      partsUsed: r.parts_used || [],
      timestamp: r.created_at,
      createdAt: r.created_at
    }));
  },

  async createRepair({
    customerName,
    phone = '',
    deviceModel,
    issue = '',
    cost = 0,
    estimatedCost = 0,
    status = 'Pending',
    isPaid = false,
    partsUsed = []
  }) {
    const customerId = await customerService.findOrCreateCustomerByName(customerName, phone);

    const { data, error } = await supabase
      .from('repairs')
      .insert({
        customer_id: customerId,
        device_model: deviceModel,
        issue,
        cost: Number(cost || 0),
        estimated_cost: Number(estimatedCost || 0),
        status,
        is_paid: Boolean(isPaid),
        parts_used: partsUsed
      })
      .select()
      .single();

    if (error) throw error;
    return {
      id: data.id,
      customerName,
      phone,
      ...data,
      timestamp: data.created_at
    };
  },

  async updateRepair(id, updates) {
    const payload = {};
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.cost !== undefined) payload.cost = Number(updates.cost);
    if (updates.estimatedCost !== undefined) payload.estimated_cost = Number(updates.estimatedCost);
    if (updates.isPaid !== undefined) payload.is_paid = Boolean(updates.isPaid);
    if (updates.partsUsed !== undefined) payload.parts_used = updates.partsUsed;
    if (updates.issue !== undefined) payload.issue = updates.issue;
    if (updates.deviceModel !== undefined) payload.device_model = updates.deviceModel;

    const { data, error } = await supabase
      .from('repairs')
      .update(payload)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async deleteRepair(id) {
    const { error } = await supabase
      .from('repairs')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return true;
  }
};

// ==========================================
// 7. EXPENSES SERVICE
// ==========================================
export const expenseService = {
  async getExpenses({ limit = 1000, force = false } = {}) {
    return cachedFetch(
      `expenses:${limit}`,
      async () => {
        const { data, error } = await supabase
          .from('expenses')
          .select('id, amount, category, note, created_at')
          .order('created_at', { ascending: false })
          .limit(limit);

        if (error) throw error;
        return (data || []).map(e => ({
          id: e.id,
          itemName: e.note || e.category || 'Expense',
          amount: Number(e.amount),
          category: e.category || 'General',
          note: e.note || '',
          timestamp: e.created_at,
          createdAt: e.created_at
        }));
      },
      { ttlMs: 25000, force }
    );
  },

  async createExpense({ itemName, amount, category = 'General', expenseDate = null }) {
    const createdAt = expenseDate ? new Date(expenseDate).toISOString() : new Date().toISOString();

    const { data, error } = await supabase
      .from('expenses')
      .insert({
        amount: Number(amount),
        category: category || 'General',
        note: itemName,
        created_at: createdAt
      })
      .select()
      .single();

    if (error) throw error;
    invalidateCache('expenses:');
    return {
      id: data.id,
      itemName: data.note,
      amount: Number(data.amount),
      category: data.category,
      timestamp: data.created_at
    };
  },

  async deleteExpense(id) {
    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', id);

    if (error) throw error;
    invalidateCache('expenses:');
    return true;
  }
};

// ==========================================
// 8. PENDING ORDERS SERVICE
// ==========================================
export const pendingOrderService = {
  async getPendingOrders({ limit = 200 } = {}) {
    const { data, error } = await supabase
      .from('pending_orders')
      .select('id, customer_id, note, items, total_amount, discount, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data || []).map(p => ({
      id: p.id,
      customerId: p.customer_id,
      note: p.note,
      phone: p.phone || '',
      items: p.items || [],
      totalAmount: Number(p.total_amount),
      discount: Number(p.discount || 0),
      createdAt: p.created_at,
      timestamp: p.created_at
    }));
  },

  async createPendingOrder({ note, phone = '', items = [], totalAmount, discount = 0 }) {
    let customerId = null;
    if (note && note.trim() && note.trim() !== 'No Name Provided') {
      try {
        customerId = await customerService.findOrCreateCustomerByName(note, phone);
      } catch (err) {
        console.warn('Could not find/create customer for pending sale:', err);
      }
    }

    const payload = {
      note,
      items,
      total_amount: Number(totalAmount),
      discount: Number(discount || 0)
    };

    if (customerId) {
      payload.customer_id = customerId;
    }

    const { data, error } = await supabase
      .from('pending_orders')
      .insert(payload)
      .select()
      .single();

    if (error) throw error;
    return {
      id: data.id,
      note: data.note,
      phone: phone || '',
      items: data.items,
      totalAmount: Number(data.total_amount),
      createdAt: data.created_at
    };
  },

  async updatePendingOrder(id, updates) {
    const payload = {};
    if (updates.note !== undefined) payload.note = updates.note;
    if (updates.items !== undefined) payload.items = updates.items;
    if (updates.totalAmount !== undefined) payload.total_amount = Number(updates.totalAmount);
    if (updates.discount !== undefined) payload.discount = Number(updates.discount);
    if (updates.customerId !== undefined) payload.customer_id = updates.customerId;

    if (updates.phone && updates.note) {
      try {
        await customerService.findOrCreateCustomerByName(updates.note, updates.phone);
      } catch (e) {
        console.warn('Could not update customer phone:', e);
      }
    }

    const { data, error } = await supabase
      .from('pending_orders')
      .update(payload)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async deletePendingOrder(id) {
    const { error } = await supabase
      .from('pending_orders')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return true;
  },

  subscribe(callback) {
    const channelName = `pending_orders_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pending_orders' }, () => {
        pendingOrderService.getPendingOrders().then(callback).catch(console.error);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
};

// ==========================================
// 9. SETTINGS & DASHBOARD RPC SERVICE
// ==========================================
export const dashboardService = {
  async getMetricsSummary(startDate = null, endDate = null) {
    const { data, error } = await supabase.rpc('get_dashboard_metrics', {
      p_start_date: startDate ? new Date(startDate).toISOString() : null,
      p_end_date: endDate ? new Date(endDate).toISOString() : null
    });
    if (error) throw error;
    return data;
  }
};

export const settingsService = {
  async getSetting(id, { force = false } = {}) {
    return cachedFetch(
      `setting:${id}`,
      async () => {
        const { data, error } = await supabase
          .from('settings')
          .select('data')
          .eq('id', id)
          .maybeSingle();

        if (error) throw error;
        return data?.data ?? null;
      },
      { ttlMs: id === 'public_site_visits' ? 10000 : 30000, force }
    );
  },

  async saveSetting(id, data) {
    const { error } = await supabase
      .from('settings')
      .upsert({ id, data });

    if (error) throw error;
    invalidateCache(`setting:${id}`);
    return true;
  },

  // Alias for backward compatibility
  async setSetting(id, data) {
    return this.saveSetting(id, data);
  },

  async getPublicCategoryVisibility() {
    try {
      const data = await this.getSetting('public_categories_visibility');
      return Array.isArray(data?.hiddenIds) ? data.hiddenIds : [];
    } catch (e) {
      console.error('Failed to load category visibility:', e);
      return [];
    }
  },

  async setPublicCategoryVisibility(hiddenIds) {
    return await this.saveSetting('public_categories_visibility', { hiddenIds: Array.from(new Set(hiddenIds)) });
  },

  subscribe(id, callback) {
    const channelName = `setting_${id}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settings', filter: `id=eq.${id}` }, (payload) => {
        invalidateCache(`setting:${id}`);
        if (payload?.new?.data) {
          callback(payload.new.data);
        } else {
          this.getSetting(id, { force: true }).then(callback).catch(console.error);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
};

// ==========================================
// 10. CUSTOMER INQUIRIES & CHAT SERVICE
// ==========================================
function mapInquiryRow(row) {
  return {
    id: row.id,
    name: row.name || '',
    phone: row.phone || '',
    service: row.service || 'General Inquiry',
    message: row.message || '',
    source: row.source || 'System Web',
    status: row.status || 'new',
    createdAt: row.created_at || row.createdAt
  };
}

export const inquiryService = {
  async getInquiries({ limit = 300, force = false } = {}) {
    return cachedFetch(
      `inquiries:${limit}`,
      async () => {
        try {
          const { data, error } = await supabase
            .from('inquiries')
            .select('id, name, phone, service, message, source, status, created_at')
            .order('created_at', { ascending: false })
            .limit(limit);

          if (!error) {
            return (data || []).map(mapInquiryRow);
          }
        } catch (tableErr) {
          console.warn('Falling back to legacy inquiries setting:', tableErr?.message);
        }

        const legacy = await settingsService.getSetting('customer_inquiries', { force: true });
        if (Array.isArray(legacy?.items)) {
          return legacy.items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        }
        return [];
      },
      { ttlMs: 15000, force }
    );
  },

  async getUnreadCount() {
    const { count, error } = await supabase
      .from('inquiries')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'new');
    if (error) return 0;
    return count || 0;
  },

  async createInquiry({ name, phone, service, message, source = 'System Web' }) {
    const newInquiry = {
      id: 'inq_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      name: name.trim(),
      phone: phone.trim(),
      service: service || 'General Inquiry',
      message: message ? message.trim() : '',
      source: source || 'System Web',
      status: 'new',
      created_at: new Date().toISOString()
    };

    try {
      const { data, error } = await supabase
        .from('inquiries')
        .insert(newInquiry)
        .select('id, name, phone, service, message, source, status, created_at')
        .single();

      if (!error && data) {
        invalidateCache('inquiries:');
        return mapInquiryRow(data);
      }
    } catch (err) {
      console.warn('Table insert failed, falling back to legacy setting:', err?.message);
    }

    const existing = await this.getInquiries({ force: true });
    const legacyRow = mapInquiryRow(newInquiry);
    await settingsService.saveSetting('customer_inquiries', { items: [legacyRow, ...existing] });
    invalidateCache('inquiries:');
    return legacyRow;
  },

  async updateInquiryStatus(id, status) {
    const { error } = await supabase
      .from('inquiries')
      .update({ status })
      .eq('id', id);

    if (error) throw error;
    invalidateCache('inquiries:');
    return true;
  },

  async deleteInquiry(id) {
    const { error } = await supabase
      .from('inquiries')
      .delete()
      .eq('id', id);

    if (error) throw error;
    invalidateCache('inquiries:');
    return true;
  },

  async markAllAsRead() {
    const { error } = await supabase
      .from('inquiries')
      .update({ status: 'read' })
      .eq('status', 'new');

    if (error) throw error;
    invalidateCache('inquiries:');
    return await this.getInquiries({ force: true });
  },

  subscribe(callback) {
    this.getInquiries({ force: true }).then(callback).catch(console.error);

    const channelName = `inquiries_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inquiries' }, () => {
        this.getInquiries({ force: true }).then(callback).catch(console.error);
      })
      .subscribe();

    const refreshIfVisible = () => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
        this.getInquiries({ force: true }).then(callback).catch(console.error);
      }
    };

    const interval = setInterval(refreshIfVisible, 60000);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', refreshIfVisible);
    }

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', refreshIfVisible);
      }
    };
  }
};
